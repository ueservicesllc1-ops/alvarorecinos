using System.Collections.Concurrent;
using System.Text.Json;
using AlvaroRecinosWeb;
using Microsoft.AspNetCore.Http.Features;

var builder = WebApplication.CreateBuilder(args);

// Allow up to 250 MB uploads for audio & video files via Backblaze B2 S3 Proxy
builder.WebHost.ConfigureKestrel(opts =>
{
    opts.Limits.MaxRequestBodySize = 250L * 1024 * 1024;
});
builder.Services.Configure<FormOptions>(opts =>
{
    opts.MultipartBodyLengthLimit = 250L * 1024 * 1024;
});

builder.Services.AddSingleton<B2S3ProxyService>();
builder.Services.ConfigureHttpJsonOptions(opts =>
{
    opts.SerializerOptions.PropertyNamingPolicy = JsonNamingPolicy.CamelCase;
});

var app = builder.Build();

app.UseDefaultFiles();
app.UseStaticFiles(new StaticFileOptions
{
    OnPrepareResponse = ctx =>
    {
        var ext = Path.GetExtension(ctx.File.Name).ToLowerInvariant();
        if (ext is ".html" or ".css" or ".js")
        {
            ctx.Context.Response.Headers.CacheControl = "no-cache, no-store, must-revalidate";
            ctx.Context.Response.Headers.Pragma = "no-cache";
            ctx.Context.Response.Headers.Expires = "0";
        }
    }
});

var activeTokens = new ConcurrentDictionary<string, DateTime>();

bool IsAuthorized(HttpRequest req)
{
    if (!req.Headers.TryGetValue("X-Admin-Token", out var tokenVal)) return false;
    var token = tokenVal.ToString();
    if (activeTokens.TryGetValue(token, out var expiresAt))
    {
        if (expiresAt > DateTime.UtcNow) return true;
        activeTokens.TryRemove(token, out _);
    }
    return false;
}

// Serve clean /admin route
app.MapGet("/admin", (IWebHostEnvironment env) =>
{
    var path = Path.Combine(env.ContentRootPath, "wwwroot", "admin.html");
    return File.Exists(path)
        ? Results.File(path, "text/html; charset=utf-8")
        : Results.NotFound("admin.html not found");
});

// ================= ADMIN AUTH FOR MEDIA PROXY =================

app.MapPost("/api/admin/login", (LoginRequest req, IConfiguration config) =>
{
    var configuredPass = config["Admin:Password"] ?? "alvaro2026";
    if (req.Password != configuredPass)
        return Results.Unauthorized();

    var token = Guid.NewGuid().ToString("N") + Guid.NewGuid().ToString("N");
    activeTokens[token] = DateTime.UtcNow.AddHours(24);
    return Results.Ok(new { token });
});

// ================= BACKBLAZE B2 S3 PROXY =================

app.MapGet("/api/media/status", (B2S3ProxyService b2) => Results.Ok(b2.GetStatus()));

app.MapPost("/api/media/upload", async (HttpRequest req, B2S3ProxyService b2, CancellationToken ct) =>
{
    if (!IsAuthorized(req)) return Results.Unauthorized();
    if (!req.HasFormContentType) return Results.BadRequest(new { error = "Se esperaba multipart/form-data." });

    var form = await req.ReadFormAsync(ct);
    var file = form.Files.GetFile("file");
    if (file == null || file.Length == 0)
        return Results.BadRequest(new { error = "No se recibió ningún archivo." });

    var folder = form["folder"].ToString();
    try
    {
        var result = await b2.UploadAsync(file, folder, ct);
        return Results.Ok(result);
    }
    catch (InvalidOperationException ex)
    {
        return Results.BadRequest(new { error = ex.Message });
    }
    catch (Exception ex)
    {
        return Results.Problem($"Error al subir a Backblaze B2: {ex.Message}");
    }
});

// Stream/Proxy images, audio, and video from Backblaze B2 (with Range support)
app.MapGet("/api/media/{*key}", async (string key, HttpContext ctx, B2S3ProxyService b2) =>
{
    return await b2.ProxyGetAsync(key, ctx);
});

app.MapDelete("/api/media/{*key}", async (string key, HttpRequest req, B2S3ProxyService b2, CancellationToken ct) =>
{
    if (!IsAuthorized(req)) return Results.Unauthorized();
    var ok = await b2.DeleteAsync(key, ct);
    return ok ? Results.Ok(new { ok = true }) : Results.NotFound();
});

var port = Environment.GetEnvironmentVariable("PORT");
var listenUrl = string.IsNullOrWhiteSpace(port)
    ? "http://localhost:5000"
    : $"http://0.0.0.0:{port}";

app.Run(listenUrl);
