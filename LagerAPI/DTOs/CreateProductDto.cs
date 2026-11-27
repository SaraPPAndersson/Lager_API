using System.ComponentModel.DataAnnotations;

namespace LagerAPI.DTOs;

// Data för att skapa en ny artikel
public class CreateProductDto
{
    [Required, MaxLength(50)]
    public string Sku { get; set; } = string.Empty;

    [Required, MaxLength(200)]
    public string Name { get; set; } = string.Empty;

    [MaxLength(1000)]
    public string? Description { get; set; }

    // Startsaldo (kan inte vara negativt)
    [Range(0, int.MaxValue)]
    public int InitialQuantity { get; set; }

    [Range(0, int.MaxValue)]
    public int MinimumStock { get; set; }

    [MaxLength(50)]
    public string? Location { get; set; }

    // Kategori (valfri). Måste finnas om den anges.
    public int? CategoryId { get; set; }
}
