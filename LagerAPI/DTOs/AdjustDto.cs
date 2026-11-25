using System.ComponentModel.DataAnnotations;

namespace LagerAPI.DTOs;

// Data för att rätta saldot manuellt, t.ex. efter inventering
public class AdjustDto
{
    // Det rätta saldot (inte skillnaden)
    [Range(0, int.MaxValue)]
    public int NewQuantity { get; set; }

    // Kommentar krävs så att man i historiken ser varför saldot rättades
    [Required, MaxLength(500)]
    public string Comment { get; set; } = string.Empty;
}
