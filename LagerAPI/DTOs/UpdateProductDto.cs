using System.ComponentModel.DataAnnotations;

namespace LagerAPI.DTOs;

// Data för att ändra en artikel. Saldot ändras inte här (det görs via leverans/uttag/justering).
public class UpdateProductDto
{
    [Required, MaxLength(200)]
    public string Name { get; set; } = string.Empty;

    [MaxLength(1000)]
    public string? Description { get; set; }

    [Range(0, int.MaxValue)]
    public int MinimumStock { get; set; }

    [MaxLength(50)]
    public string? Location { get; set; }

    // Kategori (valfri). Null tar bort kategorin från artikeln.
    public int? CategoryId { get; set; }

    // Versionen du hämtade artikeln med. Är den gammal har någon annan hunnit ändra (409).
    // MinLength(1) så att en tom/saknad version ger 400 och inte tolkas som "ändrad av någon annan"
    [Required, MinLength(1)]
    public byte[] RowVersion { get; set; } = [];
}
