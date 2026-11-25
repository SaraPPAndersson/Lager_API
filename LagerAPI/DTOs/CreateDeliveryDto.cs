using System.ComponentModel.DataAnnotations;

namespace LagerAPI.DTOs;

// Data för att registrera en inleverans
public class CreateDeliveryDto
{
    public int ProductId { get; set; }

    // Antal som kom in, minst 1
    [Range(1, int.MaxValue)]
    public int Quantity { get; set; }

    [MaxLength(200)]
    public string? Supplier { get; set; }
}
