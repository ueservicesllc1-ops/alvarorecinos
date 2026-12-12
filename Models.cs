namespace AlvaroRecinosWeb;

public class DatabaseState
{
    public SiteSettings Settings { get; set; } = new();
    public List<VideoItem> Videos { get; set; } = new();
    public List<ProductItem> Products { get; set; } = new();
    public List<GalleryPhoto> Gallery { get; set; } = new();
    public List<FanMessage> Messages { get; set; } = new();
    public List<BookingRequest> Bookings { get; set; } = new();
    public List<OrderRecord> Orders { get; set; } = new();
}

public class SiteSettings
{
    public string ArtistName { get; set; } = "Álvaro Recinos";
    public string HeroTagline { get; set; } = "ADORACIÓN · MÚSICA · MINISTERIO";
    public string HeroTitle { get; set; } = "Álvaro Recinos";
    public string HeroSubtitle { get; set; } = "Llevando un mensaje de fe, esperanza y adoración a cada generación a través de la música.";
    public string HeroImageUrl { get; set; } = "/assets/hero-artist.jpg";
    public string SpotifyUrl { get; set; } = "https://open.spotify.com/";
    public string SpotifyEmbedUrl { get; set; } = "";
    public string YoutubeChannelUrl { get; set; } = "https://www.youtube.com/";
    public string InstagramUrl { get; set; } = "https://www.instagram.com/";
    public string FacebookUrl { get; set; } = "https://www.facebook.com/";
    public string TikTokUrl { get; set; } = "https://www.tiktok.com/";
    public string WhatsappNumber { get; set; } = "50200000000";
    public string BookingEmail { get; set; } = "invitaciones@alvarorecinos.com";
    public string AdminPassword { get; set; } = "alvaro2026";
}

public class PublicSiteSettings
{
    public string ArtistName { get; set; } = "";
    public string HeroTagline { get; set; } = "";
    public string HeroTitle { get; set; } = "";
    public string HeroSubtitle { get; set; } = "";
    public string HeroImageUrl { get; set; } = "";
    public string SpotifyUrl { get; set; } = "";
    public string SpotifyEmbedUrl { get; set; } = "";
    public string YoutubeChannelUrl { get; set; } = "";
    public string InstagramUrl { get; set; } = "";
    public string FacebookUrl { get; set; } = "";
    public string TikTokUrl { get; set; } = "";
    public string WhatsappNumber { get; set; } = "";
    public string BookingEmail { get; set; } = "";

    public static PublicSiteSettings From(SiteSettings s) => new()
    {
        ArtistName = s.ArtistName,
        HeroTagline = s.HeroTagline,
        HeroTitle = s.HeroTitle,
        HeroSubtitle = s.HeroSubtitle,
        HeroImageUrl = s.HeroImageUrl,
        SpotifyUrl = s.SpotifyUrl,
        SpotifyEmbedUrl = s.SpotifyEmbedUrl,
        YoutubeChannelUrl = s.YoutubeChannelUrl,
        InstagramUrl = s.InstagramUrl,
        FacebookUrl = s.FacebookUrl,
        TikTokUrl = s.TikTokUrl,
        WhatsappNumber = s.WhatsappNumber,
        BookingEmail = s.BookingEmail
    };
}

public class VideoItem
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N")[..8];
    public string Title { get; set; } = "";
    public string YoutubeUrl { get; set; } = "";
    public string YoutubeId { get; set; } = "";
    public string Description { get; set; } = "";
    public string Category { get; set; } = "Video Oficial";
    public bool Featured { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class ProductItem
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N")[..8];
    public string Name { get; set; } = "";
    public decimal Price { get; set; }
    public string Category { get; set; } = "Ropa";
    public List<string> Sizes { get; set; } = new() { "S", "M", "L", "XL" };
    public string Description { get; set; } = "";
    public string ImageUrl { get; set; } = "";
    public bool InStock { get; set; } = true;
    public string Badge { get; set; } = "";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class GalleryPhoto
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N")[..8];
    public string Title { get; set; } = "";
    public string Caption { get; set; } = "";
    public string Category { get; set; } = "En Vivo";
    public string ImageUrl { get; set; } = "";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class FanMessage
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N")[..8];
    public string Name { get; set; } = "";
    public string City { get; set; } = "";
    public string Type { get; set; } = "Mensaje";
    public string Message { get; set; } = "";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class BookingRequest
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N")[..8];
    public string ChurchName { get; set; } = "";
    public string ContactName { get; set; } = "";
    public string Email { get; set; } = "";
    public string Phone { get; set; } = "";
    public string CityCountry { get; set; } = "";
    public string EventDate { get; set; } = "";
    public string EventType { get; set; } = "Noche de Adoración";
    public string EstimatedAttendance { get; set; } = "";
    public string Details { get; set; } = "";
    public string Status { get; set; } = "Pendiente";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class OrderLineItem
{
    public string ProductId { get; set; } = "";
    public string Name { get; set; } = "";
    public string Size { get; set; } = "";
    public int Quantity { get; set; }
    public decimal UnitPrice { get; set; }
}

public class OrderRecord
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N")[..8];
    public string CustomerName { get; set; } = "";
    public string CustomerEmail { get; set; } = "";
    public string CustomerPhone { get; set; } = "";
    public string ShippingAddress { get; set; } = "";
    public List<OrderLineItem> Items { get; set; } = new();
    public decimal Total { get; set; }
    public string Status { get; set; } = "Nuevo";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public record LoginRequest(string Password);
public record StatusUpdateRequest(string Status);
