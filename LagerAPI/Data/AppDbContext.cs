using LagerAPI.Models;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace LagerAPI.Data;

// Databaskontexten: kopplar modellerna till SQL Server.
// IdentityDbContext ger oss tabellerna för användare och roller.
public class AppDbContext : IdentityDbContext<AppUser>
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
    {
    }

    // Våra egna tabeller
    public DbSet<Product> Products => Set<Product>();
    public DbSet<Category> Categories => Set<Category>();
    public DbSet<Delivery> Deliveries => Set<Delivery>();
    public DbSet<HistoryEntry> HistoryEntries => Set<HistoryEntry>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        // Måste anropas först, annars skapas inte Identity-tabellerna
        base.OnModelCreating(builder);

        // Artikelnummer måste vara unikt
        builder.Entity<Product>()
            .HasIndex(p => p.Sku)
            .IsUnique();

        // Kategorinamnet måste vara unikt
        builder.Entity<Category>()
            .HasIndex(c => c.Name)
            .IsUnique();

        // Restrict = man kan inte radera en kategori som har artiklar
        builder.Entity<Product>()
            .HasOne(p => p.Category)
            .WithMany(c => c.Products)
            .HasForeignKey(p => p.CategoryId)
            .OnDelete(DeleteBehavior.Restrict);

        // Restrict = man kan inte radera en produkt som har leveranser/historik.
        // Det skyddar historiken och undviker flera kaskadvägar i SQL Server.
        builder.Entity<Delivery>()
            .HasOne(d => d.Product)
            .WithMany(p => p.Deliveries)
            .HasForeignKey(d => d.ProductId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.Entity<Delivery>()
            .HasOne(d => d.ReceivedByUser)
            .WithMany(u => u.Deliveries)
            .HasForeignKey(d => d.ReceivedByUserId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.Entity<HistoryEntry>()
            .HasOne(h => h.Product)
            .WithMany(p => p.HistoryEntries)
            .HasForeignKey(h => h.ProductId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.Entity<HistoryEntry>()
            .HasOne(h => h.User)
            .WithMany(u => u.HistoryEntries)
            .HasForeignKey(h => h.UserId)
            .OnDelete(DeleteBehavior.Restrict);

        // Kopplingen till leverans är valfri (null för uttag/justeringar)
        builder.Entity<HistoryEntry>()
            .HasOne(h => h.Delivery)
            .WithMany()
            .HasForeignKey(h => h.DeliveryId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
