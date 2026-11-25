namespace LagerAPI.DTOs;

// En rad i en artikels historik
public class HistoryEntryDto
{
    public int Id { get; set; }

    // Created, Delivery, Withdrawal eller Adjustment
    public string ChangeType { get; set; } = string.Empty;

    // Positivt = in, negativt = ut
    public int QuantityChange { get; set; }

    // Saldot direkt efter ändringen
    public int QuantityAfter { get; set; }

    public string? Comment { get; set; }
    public DateTime Timestamp { get; set; }

    // Namnet på den som gjorde ändringen
    public string UserName { get; set; } = string.Empty;

    // Kopplad leverans, om ändringen kom från en leverans
    public int? DeliveryId { get; set; }
}
