namespace LagerAPI.DTOs;

// Så här visas en leverans utåt
public class DeliveryDto
{
    public int Id { get; set; }
    public int ProductId { get; set; }
    public string ProductSku { get; set; } = string.Empty;
    public string ProductName { get; set; } = string.Empty;
    public int Quantity { get; set; }
    public string? Supplier { get; set; }
    public DateTime DeliveredAt { get; set; }

    // Namnet på den som tog emot leveransen
    public string ReceivedBy { get; set; } = string.Empty;
}
