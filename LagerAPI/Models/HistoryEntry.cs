using System.ComponentModel.DataAnnotations;

namespace LagerAPI.Models;

// En rad i historiken: loggar varje ändring av en produkts saldo
public class HistoryEntry
{
    public int Id { get; set; }

    public int ProductId { get; set; }
    public Product Product { get; set; } = null!;

    public StockChangeType ChangeType { get; set; }

    // Hur mycket saldot ändrades: positivt in, negativt ut
    public int QuantityChange { get; set; }

    // Saldot direkt efter ändringen, så man ser historiken utan att räkna om
    public int QuantityAfter { get; set; }

    [MaxLength(500)]
    public string? Comment { get; set; }

    public DateTime Timestamp { get; set; } = DateTime.UtcNow;

    // Vem som gjorde ändringen
    [Required]
    public string UserId { get; set; } = string.Empty;
    public AppUser User { get; set; } = null!;

    // Kopplad leverans om ändringen kom från en leverans, annars null
    public int? DeliveryId { get; set; }
    public Delivery? Delivery { get; set; }
}
