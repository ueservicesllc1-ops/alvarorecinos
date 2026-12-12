using System.Text.Json;
using System.Text.RegularExpressions;

namespace AlvaroRecinosWeb;

public class DataStore
{
    private readonly string _filePath;
    private readonly SemaphoreSlim _lock = new(1, 1);
    private readonly JsonSerializerOptions _jsonOptions = new()
    {
        WriteIndented = true,
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase
    };

    private DatabaseState _state;

    public DataStore(IWebHostEnvironment env)
    {
        var dataDir = Path.Combine(env.ContentRootPath, "data");
        Directory.CreateDirectory(dataDir);
        _filePath = Path.Combine(dataDir, "db.json");
        _state = LoadOrSeed();
    }

    private DatabaseState LoadOrSeed()
    {
        if (File.Exists(_filePath))
        {
            try
            {
                var json = File.ReadAllText(_filePath);
                var parsed = JsonSerializer.Deserialize<DatabaseState>(json, _jsonOptions);
                if (parsed != null) return parsed;
            }
            catch
            {
                // Fallback to seed if corrupted
            }
        }

        var seeded = CreateSeedData();
        SaveSync(seeded);
        return seeded;
    }

    private void SaveSync(DatabaseState state)
    {
        var json = JsonSerializer.Serialize(state, _jsonOptions);
        File.WriteAllText(_filePath, json);
    }

    public async Task<T> ReadAsync<T>(Func<DatabaseState, T> reader)
    {
        await _lock.WaitAsync();
        try
        {
            return reader(_state);
        }
        finally
        {
            _lock.Release();
        }
    }

    public async Task<T> WriteAsync<T>(Func<DatabaseState, T> writer)
    {
        await _lock.WaitAsync();
        try
        {
            var result = writer(_state);
            SaveSync(_state);
            return result;
        }
        finally
        {
            _lock.Release();
        }
    }

    public static string ExtractYoutubeId(string input)
    {
        if (string.IsNullOrWhiteSpace(input)) return "";
        var trimmed = input.Trim();

        // Direct 11-char ID
        if (Regex.IsMatch(trimmed, @"^[a-zA-Z0-9_-]{11}$"))
            return trimmed;

        var patterns = new[]
        {
            @"(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/|youtube\.com\/live\/)([a-zA-Z0-9_-]{11})",
            @"[?&]v=([a-zA-Z0-9_-]{11})"
        };

        foreach (var pattern in patterns)
        {
            var match = Regex.Match(trimmed, pattern);
            if (match.Success) return match.Groups[1].Value;
        }

        return "";
    }

    private static DatabaseState CreateSeedData()
    {
        return new DatabaseState
        {
            Settings = new SiteSettings
            {
                ArtistName = "Álvaro Recinos",
                HeroTagline = "ADORACIÓN · MÚSICA · MINISTERIO",
                HeroTitle = "Álvaro Recinos",
                HeroSubtitle = "Llevando un mensaje de fe, esperanza y adoración a cada iglesia y nación a través de la música.",
                HeroImageUrl = "/assets/hero-artist.jpg",
                SpotifyUrl = "https://open.spotify.com/",
                SpotifyEmbedUrl = "",
                YoutubeChannelUrl = "https://www.youtube.com/",
                InstagramUrl = "https://www.instagram.com/",
                FacebookUrl = "https://www.facebook.com/",
                TikTokUrl = "https://www.tiktok.com/",
                WhatsappNumber = "50200000000",
                BookingEmail = "invitaciones@alvarorecinos.com",
                AdminPassword = "alvaro2026"
            },
            Videos = new List<VideoItem>
            {
                new()
                {
                    Id = "vid001",
                    Title = "Tu Presencia Es Mi Hogar (Video Oficial)",
                    YoutubeUrl = "https://www.youtube.com/watch?v=jfKfPfyJRdk",
                    YoutubeId = "jfKfPfyJRdk",
                    Description = "Sencillo principal de adoración. Puedes reemplazar este video por los videos oficiales de Álvaro Recinos desde el panel /admin.",
                    Category = "Video Oficial",
                    Featured = true,
                    CreatedAt = DateTime.UtcNow.AddDays(-10)
                },
                new()
                {
                    Id = "vid002",
                    Title = "Sesión Acústica de Adoración — En Vivo",
                    YoutubeUrl = "https://www.youtube.com/watch?v=5qap5aO4i9A",
                    YoutubeId = "5qap5aO4i9A",
                    Description = "Un tiempo íntimo de adoración acústica grabada en estudio.",
                    Category = "Acústico",
                    Featured = false,
                    CreatedAt = DateTime.UtcNow.AddDays(-5)
                }
            },
            Products = new List<ProductItem>
            {
                new()
                {
                    Id = "prd001",
                    Name = "Hoodie Oversize 'Luz & Gracia'",
                    Price = 45.00m,
                    Category = "Hoodies",
                    Sizes = new() { "S", "M", "L", "XL" },
                    Description = "Sudadera heavyweight de algodón premium en negro mate con bordado dorado minimalista en el pecho.",
                    ImageUrl = "/assets/merch-hoodie.jpg",
                    InStock = true,
                    Badge = "Más Vendido",
                    CreatedAt = DateTime.UtcNow.AddDays(-14)
                },
                new()
                {
                    Id = "prd002",
                    Name = "Camiseta 'Adoración Sin Límites'",
                    Price = 25.00m,
                    Category = "Camisetas",
                    Sizes = new() { "S", "M", "L", "XL" },
                    Description = "Camiseta corte relajado color crema 100% algodón peinado con diseño tipográfico exclusivo.",
                    ImageUrl = "/assets/merch-tee.jpg",
                    InStock = true,
                    Badge = "Nuevo",
                    CreatedAt = DateTime.UtcNow.AddDays(-7)
                },
                new()
                {
                    Id = "prd003",
                    Name = "Gorra Bordada 'AR Ministry'",
                    Price = 20.00m,
                    Category = "Gorras",
                    Sizes = new() { "Única" },
                    Description = "Gorra clásica en algodón lavado color carbón con bordado dorado de alta definición y ajuste metálico.",
                    ImageUrl = "/assets/merch-cap.jpg",
                    InStock = true,
                    Badge = "Edición Limitada",
                    CreatedAt = DateTime.UtcNow.AddDays(-3)
                }
            },
            Gallery = new List<GalleryPhoto>
            {
                new()
                {
                    Id = "gal001",
                    Title = "Noche de Adoración en Vivo",
                    Caption = "Unidos en un mismo espíritu levantando adoración.",
                    Category = "En Vivo",
                    ImageUrl = "/assets/gallery-live.jpg",
                    CreatedAt = DateTime.UtcNow.AddDays(-8)
                },
                new()
                {
                    Id = "gal002",
                    Title = "Sesión de Grabación Acústica",
                    Caption = "Preparando nuevas canciones desde el estudio.",
                    Category = "Estudio",
                    ImageUrl = "/assets/gallery-studio.jpg",
                    CreatedAt = DateTime.UtcNow.AddDays(-4)
                },
                new()
                {
                    Id = "gal003",
                    Title = "Retrato Oficial — Gira 2026",
                    Caption = "Momento previo a subir al escenario.",
                    Category = "Ministerio",
                    ImageUrl = "/assets/hero-artist.jpg",
                    CreatedAt = DateTime.UtcNow.AddDays(-1)
                }
            },
            Messages = new List<FanMessage>
            {
                new()
                {
                    Id = "msg001",
                    Name = "María Fernanda G.",
                    City = "Ciudad de Guatemala",
                    Type = "Testimonio",
                    Message = "Tus canciones han sido de enorme bendición para mi familia en momentos difíciles. ¡Dios siga usando tu voz!",
                    CreatedAt = DateTime.UtcNow.AddDays(-3)
                },
                new()
                {
                    Id = "msg002",
                    Name = "Carlos Morales",
                    City = "San Salvador",
                    Type = "Mensaje",
                    Message = "¡Esperamos verte pronto en nuestra iglesia! Que el Señor multiplique tu ministerio.",
                    CreatedAt = DateTime.UtcNow.AddDays(-1)
                }
            }
        };
    }
}
