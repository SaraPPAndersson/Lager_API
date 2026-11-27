using System.ComponentModel.DataAnnotations;

namespace LagerAPI.Models;

// En kategori som artiklar kan sorteras in i, t.ex. "Verktyg" eller "Målning"
public class Category
{
    public int Id { get; set; }

    // Namnet måste vara unikt (unikt index sätts i DbContext)
    [Required, MaxLength(100)]
    public string Name { get; set; } = string.Empty;

    // Navigering: artiklarna i kategorin
    public ICollection<Product> Products { get; set; } = new List<Product>();
}
