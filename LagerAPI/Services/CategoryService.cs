using LagerAPI.Data;
using LagerAPI.DTOs;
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
}
