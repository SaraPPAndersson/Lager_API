namespace LagerAPI.DTOs;

// Så här visas en artikel utåt
public class ProductDto
{
    public int Id { get; set; }
    public string Sku { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public int Quantity { get; set; }
    public int MinimumStock { get; set; }
    public string? Location { get; set; }
    public DateTime CreatedAt { get; set; }

    // True när saldot är under minimisaldot (bör beställas)
    public bool IsLowStock { get; set; }

    // Versionsstämpel. Skickas tillbaka vid ändring så vi upptäcker samtidiga ändringar.
    public byte[] RowVersion { get; set; } = [];
}
