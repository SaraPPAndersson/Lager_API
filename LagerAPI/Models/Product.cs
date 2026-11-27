using System.ComponentModel.DataAnnotations;

namespace LagerAPI.Models;

// En artikel i lagret
public class Product
{
    public int Id { get; set; }

    // Artikelnummer, unikt per produkt (unikt index sätts i DbContext)
    [Required, MaxLength(50)]
    public string Sku { get; set; } = string.Empty;

    [Required, MaxLength(200)]
    public string Name { get; set; } = string.Empty;

    [MaxLength(1000)]
    public string? Description { get; set; }

    // Nuvarande saldo i lagret
    public int Quantity { get; set; }

    // Under denna nivå bör produkten beställas på nytt
    public int MinimumStock { get; set; }

    // Var i lagret produkten finns, t.ex. "Hylla A3"
    [MaxLength(50)]
    public string? Location { get; set; }

    // Kategori (valfri). Null = artikeln har ingen kategori.
    public int? CategoryId { get; set; }
    public Category? Category { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    // Uppdateras automatiskt av SQL Server vid varje ändring.
    // EF Core använder den för att upptäcka om två användare ändrar samma produkt samtidigt.
    [Timestamp]
    public byte[] RowVersion { get; set; } = [];

    // Navigering: leveranser och historik för produkten
    public ICollection<Delivery> Deliveries { get; set; } = new List<Delivery>();
    public ICollection<HistoryEntry> HistoryEntries { get; set; } = new List<HistoryEntry>();
}
