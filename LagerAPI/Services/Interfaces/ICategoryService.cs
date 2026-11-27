using LagerAPI.DTOs;

namespace LagerAPI.Services.Interfaces;

public interface ICategoryService
{
    // Alla kategorier sorterade på namn
    Task<IReadOnlyList<CategoryDto>> GetAllAsync();

    // Skapar en ny kategori. Namnet måste vara unikt (stora/små bokstäver spelar ingen roll).
    Task<ServiceResult<CategoryDto>> CreateAsync(CreateCategoryDto dto);
}
