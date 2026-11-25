using System.ComponentModel.DataAnnotations;

namespace LagerAPI.Models;

// En inleverans av en produkt till lagret
public class Delivery
{
    public int Id { get; set; }

    // Vilken produkt som levererades (främmande nyckel)
    public int ProductId { get; set; }
    public Product Product { get; set; } = null!;

    // Antal som kom in, måste vara minst 1
    [Range(1, int.MaxValue)]
    public int Quantity { get; set; }

    [MaxLength(200)]
    public string? Supplier { get; set; }

    public DateTime DeliveredAt { get; set; } = DateTime.UtcNow;

    // Vem som tog emot leveransen (Identity använder string som Id)
    [Required]
    public string ReceivedByUserId { get; set; } = string.Empty;
    public AppUser ReceivedByUser { get; set; } = null!;
}
