using LagerAPI.Data;
using LagerAPI.DTOs;
using LagerAPI.Models;
using LagerAPI.Services.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace LagerAPI.Services;

public class CategoryService : ICategoryService
{
    private readonly AppDbContext _context;

    public CategoryService(AppDbContext context)
    {
        _context = context;
    }

    public async Task<IReadOnlyList<CategoryDto>> GetAllAsync()
    {
        // AsNoTracking: vi bara läser
        return await _context.Categories
            .AsNoTracking()
            .OrderBy(c => c.Name)
            .Select(c => new CategoryDto { Id = c.Id, Name = c.Name })
            .ToListAsync();
    }

    public async Task<ServiceResult<CategoryDto>> CreateAsync(CreateCategoryDto dto)
    {
        var name = dto.Name.Trim();
        if (name.Length == 0)
        {
            return ServiceResult<CategoryDto>.Invalid("Kategorin måste ha ett namn.");
        }

        // "verktyg" och "Verktyg" räknas som samma namn
        var lower = name.ToLower();
        if (await _context.Categories.AnyAsync(c => c.Name.ToLower() == lower))
        {
            return ServiceResult<CategoryDto>.Conflict($"Kategorin {name} finns redan.");
        }

        var category = new Category { Name = name };
        _context.Categories.Add(category);

        try
        {
            // Ett SaveChanges = en transaktion: kategorin sparas helt eller inte alls (rollback vid fel)
            await _context.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            // Om någon hann skapa samma namn mellan kontrollen och sparandet stoppar det unika indexet oss här
            return ServiceResult<CategoryDto>.Conflict($"Kategorin {name} finns redan.");
        }

        return ServiceResult<CategoryDto>.Ok(new CategoryDto { Id = category.Id, Name = category.Name });
    }
}
