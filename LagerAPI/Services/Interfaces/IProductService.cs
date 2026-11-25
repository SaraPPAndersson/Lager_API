using LagerAPI.DTOs;

namespace LagerAPI.Services.Interfaces;

public interface IProductService
{
    // Listar artiklar. search = del av namn/artikelnummer, lowStockOnly = bara de under minimisaldo.
    Task<IReadOnlyList<ProductDto>> GetAllAsync(string? search, bool lowStockOnly);

    Task<ProductDto?> GetByIdAsync(int id);

    // Skapar artikel + historikrad (Created) i en och samma transaktion
    Task<ServiceResult<ProductDto>> CreateAsync(CreateProductDto dto, string userId);

    // Ändrar namn, beskrivning, minimisaldo och plats (inte saldot)
    Task<ServiceResult<ProductDto>> UpdateAsync(int id, UpdateProductDto dto);
}
