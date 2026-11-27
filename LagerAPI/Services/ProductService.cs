using LagerAPI.Data;
using LagerAPI.DTOs;
using LagerAPI.Models;
using LagerAPI.Services.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace LagerAPI.Services;

public class ProductService : IProductService
{
    private readonly AppDbContext _context;

    public ProductService(AppDbContext context)
    {
        _context = context;
    }

    public async Task<IReadOnlyList<ProductDto>> GetAllAsync(string? search, bool lowStockOnly, int? categoryId)
    {
        // AsNoTracking: vi bara läser, så EF behöver inte hålla koll på ändringar
        var query = _context.Products.AsNoTracking();

        if (categoryId is not null)
        {
            query = query.Where(p => p.CategoryId == categoryId);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim();
            query = query.Where(p => p.Name.Contains(term) || p.Sku.Contains(term));
        }

        if (lowStockOnly)
        {
            query = query.Where(p => p.Quantity < p.MinimumStock);
        }

        // Select skapar DTO:erna direkt i databasfrågan (med kategorinamnet via en JOIN)
        return await query.OrderBy(p => p.Name).Select(ToDtoExpression).ToListAsync();
    }

    public async Task<ProductDto?> GetByIdAsync(int id)
    {
        return await _context.Products
            .AsNoTracking()
            .Where(p => p.Id == id)
            .Select(ToDtoExpression)
            .FirstOrDefaultAsync();
    }

    public async Task<ServiceResult<ProductDto>> CreateAsync(CreateProductDto dto, string userId)
    {
        var sku = dto.Sku.Trim().ToUpperInvariant();

        if (await _context.Products.AnyAsync(p => p.Sku == sku))
        {
            return ServiceResult<ProductDto>.Conflict($"Artikelnummer {sku} finns redan.");
        }

        // Kategorin måste finnas om den anges
        var category = await FindCategoryAsync(dto.CategoryId);
        if (dto.CategoryId is not null && category is null)
        {
            return ServiceResult<ProductDto>.Invalid("Kategorin finns inte.");
        }

        var product = new Product
        {
            Sku = sku,
            Name = dto.Name.Trim(),
            Description = dto.Description,
            Quantity = dto.InitialQuantity,
            MinimumStock = dto.MinimumStock,
            Location = dto.Location,
            Category = category
        };

        // Historikrad som visar att artikeln lades upp med ett startsaldo
        var history = new HistoryEntry
        {
            Product = product,
            ChangeType = StockChangeType.Created,
            QuantityChange = dto.InitialQuantity,
            QuantityAfter = dto.InitialQuantity,
            Comment = "Artikel upplagd",
            UserId = userId
        };

        _context.Products.Add(product);
        _context.HistoryEntries.Add(history);

        try
        {
            // Ett SaveChanges = en transaktion: både artikel och historikrad sparas, eller ingen (rollback)
            await _context.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            // Om någon hann skapa samma artikelnummer mellan kontrollen och sparandet
            // stoppar det unika indexet i databasen oss här
            return ServiceResult<ProductDto>.Conflict($"Artikelnummer {sku} finns redan.");
        }

        return ServiceResult<ProductDto>.Ok(ToDto(product));
    }

    public async Task<ServiceResult<ProductDto>> UpdateAsync(int id, UpdateProductDto dto)
    {
        var product = await _context.Products.Include(p => p.Category).FirstOrDefaultAsync(p => p.Id == id);
        if (product is null)
        {
            return ServiceResult<ProductDto>.NotFound("Artikeln finns inte.");
        }

        // Kategorin måste finnas om den anges
        var category = await FindCategoryAsync(dto.CategoryId);
        if (dto.CategoryId is not null && category is null)
        {
            return ServiceResult<ProductDto>.Invalid("Kategorin finns inte.");
        }

        // Berättar för EF vilken version klienten utgick från. Är databasens version en annan
        // har någon annan hunnit ändra, och SaveChanges kastar DbUpdateConcurrencyException.
        _context.Entry(product).Property(p => p.RowVersion).OriginalValue = dto.RowVersion;

        product.Name = dto.Name.Trim();
        product.Description = dto.Description;
        product.MinimumStock = dto.MinimumStock;
        product.Location = dto.Location;
        product.Category = category; // null tar bort kategorin

        try
        {
            await _context.SaveChangesAsync();
        }
        catch (DbUpdateConcurrencyException)
        {
            return ServiceResult<ProductDto>.Conflict(
                "Artikeln har ändrats av någon annan. Hämta den igen och försök på nytt.");
        }

        return ServiceResult<ProductDto>.Ok(ToDto(product));
    }

    // Hämtar kategorin med id, eller null om inget id anges eller kategorin saknas
    private async Task<Category?> FindCategoryAsync(int? categoryId)
    {
        return categoryId is null
            ? null
            : await _context.Categories.FirstOrDefaultAsync(c => c.Id == categoryId);
    }

    // Översättning från modell till DTO som EF kan göra direkt i databasfrågan (används vid läsning).
    // Samma fält som ProductDto.FromModel, som används när vi redan har en inläst artikel (vid skapa/ändra).
    private static readonly System.Linq.Expressions.Expression<Func<Product, ProductDto>> ToDtoExpression =
        p => new ProductDto
        {
            Id = p.Id,
            Sku = p.Sku,
            Name = p.Name,
            Description = p.Description,
            Quantity = p.Quantity,
            MinimumStock = p.MinimumStock,
            Location = p.Location,
            CategoryId = p.CategoryId,
            CategoryName = p.Category != null ? p.Category.Name : null,
            CreatedAt = p.CreatedAt,
            IsLowStock = p.Quantity < p.MinimumStock,
            RowVersion = p.RowVersion
        };

    // Omvandlar en inläst artikel till DTO
    private static ProductDto ToDto(Product p) => ProductDto.FromModel(p);
}
