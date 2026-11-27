using LagerAPI.DTOs;

namespace LagerAPI.Services.Interfaces;

public interface ICategoryService
{
    // Alla kategorier sorterade på namn
    Task<IReadOnlyList<CategoryDto>> GetAllAsync();
}
