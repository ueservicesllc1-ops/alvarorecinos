using Amazon.Runtime;
using Amazon.S3;
using Amazon.S3.Model;
using Microsoft.AspNetCore.StaticFiles;

namespace AlvaroRecinosWeb;

public class B2Options
{
    public string Endpoint { get; set; } = "";
    public string Region { get; set; } = "us-west-004";
    public string BucketName { get; set; } = "";
    public string KeyId { get; set; } = "";
    public string ApplicationKey { get; set; } = "";

    public bool IsConfigured =>
        !string.IsNullOrWhiteSpace(Endpoint) &&
        !string.IsNullOrWhiteSpace(BucketName) &&
        !string.IsNullOrWhiteSpace(KeyId) &&
        !string.IsNullOrWhiteSpace(ApplicationKey);
}

public record MediaUploadResult(string Key, string Url, string Provider, string ContentType, long Size);

public class B2S3ProxyService
{
    private readonly B2Options _options;
    private readonly IAmazonS3? _s3Client;
    private readonly string _localRoot;
    private readonly FileExtensionContentTypeProvider _contentTypes = new();

    private static readonly Dictionary<string, string> AllowedExtensions = new(StringComparer.OrdinalIgnoreCase)
    {
        // Images
        [".jpg"] = "images", [".jpeg"] = "images", [".png"] = "images", [".webp"] = "images", [".gif"] = "images",
        // Audio / Music
        [".mp3"] = "audio", [".wav"] = "audio", [".m4a"] = "audio", [".ogg"] = "audio", [".flac"] = "audio",
        // Videos
        [".mp4"] = "videos", [".webm"] = "videos", [".mov"] = "videos"
    };

    public B2S3ProxyService(IConfiguration config, IWebHostEnvironment env)
    {
        _options = config.GetSection("BackblazeB2").Get<B2Options>() ?? new B2Options();
        _localRoot = Path.Combine(env.ContentRootPath, "wwwroot", "uploads");
        Directory.CreateDirectory(_localRoot);

        if (_options.IsConfigured)
        {
            var credentials = new BasicAWSCredentials(_options.KeyId, _options.ApplicationKey);
            var s3Config = new AmazonS3Config
            {
                ServiceURL = _options.Endpoint,
                AuthenticationRegion = _options.Region,
                ForcePathStyle = true
            };
            _s3Client = new AmazonS3Client(credentials, s3Config);
        }
    }

    public object GetStatus() => new
    {
        configured = _options.IsConfigured,
        provider = _options.IsConfigured ? "Backblaze B2 (Proxy S3)" : "Almacenamiento Local (Fallback)",
        bucket = _options.IsConfigured ? _options.BucketName : "wwwroot/uploads",
        endpoint = _options.IsConfigured ? _options.Endpoint : "local"
    };

    public async Task<MediaUploadResult> UploadAsync(IFormFile file, string? requestedFolder = null, CancellationToken ct = default)
    {
        var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (!AllowedExtensions.TryGetValue(ext, out var defaultFolder))
            throw new InvalidOperationException("Formato no permitido. Usa imágenes (JPG/PNG/WEBP), audio (MP3/WAV/M4A/OGG) o video (MP4/WEBM/MOV).");

        var folder = string.IsNullOrWhiteSpace(requestedFolder) ? defaultFolder : requestedFolder.Trim().ToLowerInvariant();
        if (folder is not ("images" or "audio" or "videos" or "products" or "gallery" or "hero"))
            folder = defaultFolder;

        var safeName = $"{DateTime.UtcNow:yyyyMMddHHmmss}-{Guid.NewGuid().ToString("N")[..8]}{ext}";
        var key = $"{folder}/{safeName}";

        if (!_contentTypes.TryGetContentType(file.FileName, out var contentType))
            contentType = string.IsNullOrWhiteSpace(file.ContentType) ? "application/octet-stream" : file.ContentType;

        if (_s3Client != null && _options.IsConfigured)
        {
            await using var stream = file.OpenReadStream();
            var putRequest = new PutObjectRequest
            {
                BucketName = _options.BucketName,
                Key = key,
                InputStream = stream,
                ContentType = contentType,
                DisablePayloadSigning = true
            };
            await _s3Client.PutObjectAsync(putRequest, ct);

            return new MediaUploadResult(
                Key: key,
                Url: $"/api/media/{key}",
                Provider: "Backblaze B2 (S3)",
                ContentType: contentType,
                Size: file.Length
            );
        }

        // Local fallback when B2 credentials are not yet configured
        var destDir = Path.Combine(_localRoot, folder);
        Directory.CreateDirectory(destDir);
        var destPath = Path.Combine(destDir, safeName);
        await using (var fs = File.Create(destPath))
        {
            await file.CopyToAsync(fs, ct);
        }

        return new MediaUploadResult(
            Key: key,
            Url: $"/api/media/{key}",
            Provider: "Local Fallback",
            ContentType: contentType,
            Size: file.Length
        );
    }

    public async Task<IResult> ProxyGetAsync(string key, HttpContext ctx)
    {
        if (string.IsNullOrWhiteSpace(key) || key.Contains(".."))
            return Results.BadRequest();

        key = key.TrimStart('/');

        if (_s3Client != null && _options.IsConfigured)
        {
            try
            {
                var getReq = new GetObjectRequest
                {
                    BucketName = _options.BucketName,
                    Key = key
                };

                var rangeHeader = ctx.Request.Headers.Range.ToString();
                if (!string.IsNullOrWhiteSpace(rangeHeader))
                {
                    getReq.ByteRange = ParseByteRange(rangeHeader);
                }

                var s3Resp = await _s3Client.GetObjectAsync(getReq, ctx.RequestAborted);
                ctx.Response.Headers.CacheControl = "public, max-age=31536000, immutable";
                ctx.Response.Headers.AcceptRanges = "bytes";

                if (!string.IsNullOrWhiteSpace(s3Resp.ContentRange))
                {
                    ctx.Response.StatusCode = StatusCodes.Status206PartialContent;
                    ctx.Response.Headers.ContentRange = s3Resp.ContentRange;
                }

                var contentType = s3Resp.Headers.ContentType ?? "application/octet-stream";
                ctx.Response.ContentType = contentType;
                if (s3Resp.ContentLength >= 0)
                    ctx.Response.ContentLength = s3Resp.ContentLength;

                using (s3Resp)
                {
                    await s3Resp.ResponseStream.CopyToAsync(ctx.Response.Body, ctx.RequestAborted);
                }
                return Results.Empty;
            }
            catch (AmazonS3Exception ex) when (ex.StatusCode == System.Net.HttpStatusCode.NotFound)
            {
                // Try local fallback if object wasn't in B2 yet
            }
        }

        var localPath = Path.Combine(_localRoot, key.Replace('/', Path.DirectorySeparatorChar));
        if (!File.Exists(localPath))
            return Results.NotFound();

        if (!_contentTypes.TryGetContentType(localPath, out var mime))
            mime = "application/octet-stream";

        ctx.Response.Headers.CacheControl = "public, max-age=31536000, immutable";
        return Results.File(localPath, mime, enableRangeProcessing: true);
    }

    public async Task<bool> DeleteAsync(string key, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(key) || key.Contains("..")) return false;
        key = key.TrimStart('/');

        if (_s3Client != null && _options.IsConfigured)
        {
            await _s3Client.DeleteObjectAsync(_options.BucketName, key, ct);
            return true;
        }

        var localPath = Path.Combine(_localRoot, key.Replace('/', Path.DirectorySeparatorChar));
        if (File.Exists(localPath))
        {
            File.Delete(localPath);
            return true;
        }
        return false;
    }

    private static ByteRange? ParseByteRange(string rangeHeader)
    {
        // Format: bytes=start-end
        if (!rangeHeader.StartsWith("bytes=", StringComparison.OrdinalIgnoreCase))
            return null;
        var part = rangeHeader[6..].Split(',')[0].Trim();
        var bounds = part.Split('-');
        if (bounds.Length != 2) return null;
        if (long.TryParse(bounds[0], out var start))
        {
            if (long.TryParse(bounds[1], out var end))
                return new ByteRange(start, end);
            return new ByteRange($"bytes={start}-");
        }
        return null;
    }
}
