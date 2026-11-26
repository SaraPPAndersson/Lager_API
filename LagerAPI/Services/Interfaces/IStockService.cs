using LagerAPI.DTOs;

namespace LagerAPI.Services.Interfaces;

// Allt som ändrar eller visar lagersaldo: leveranser, uttag, justeringar och historik
public interface IStockService
{
    // Tar emot en leverans: ökar saldot och skriver leverans + historikrad i en transaktion
    Task<ServiceResult<DeliveryDto>> ReceiveDeliveryAsync(CreateDeliveryDto dto, string userId);

    // Tar ut varor: minskar saldot (aldrig under 0) och skriver historikrad i en transaktion
    Task<ServiceResult<ProductDto>> WithdrawAsync(int productId, WithdrawDto dto, string userId);

    // Rättar saldot manuellt och skriver historikrad i en transaktion
    Task<ServiceResult<ProductDto>> AdjustAsync(int productId, AdjustDto dto, string userId);

    // Historik för en artikel, nyast först. from/to är valfria datum och båda dagarna räknas med.
    Task<ServiceResult<IReadOnlyList<HistoryEntryDto>>> GetHistoryAsync(int productId, DateOnly? from, DateOnly? to);

    // Leveranser, nyast först. Med productId visas bara den artikelns leveranser.
    Task<IReadOnlyList<DeliveryDto>> GetDeliveriesAsync(int? productId);

    Task<DeliveryDto?> GetDeliveryByIdAsync(int id);
}
