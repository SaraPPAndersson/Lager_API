using System.ComponentModel.DataAnnotations;

namespace LagerAPI.DTOs;

// Data för att ta ut varor ur lagret
public class WithdrawDto
{
    // Antal som tas ut, minst 1 (får inte vara mer än saldot, det kontrolleras i tjänsten)
    [Range(1, int.MaxValue)]
    public int Quantity { get; set; }

    [MaxLength(500)]
    public string? Comment { get; set; }
}
