using LagerAPI.Data;
using LagerAPI.DTOs;
using LagerAPI.Models;
using LagerAPI.Services.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace LagerAPI.Services;

public class StockService : IStockService
{
    private const string ConcurrencyMessage =
        "Saldot ändrades av någon annan samtidigt. Inget sparades, försök igen.";

    private readonly AppDbContext _context;

    public StockService(AppDbContext context)
    {
        _context = context;
    }

    public async Task<ServiceResult<DeliveryDto>> ReceiveDeliveryAsync(CreateDeliveryDto dto, string userId)
    {
        var product = await _context.Products.FirstOrDefaultAsync(p => p.Id == dto.ProductId);
        if (product is null)
        {
            return ServiceResult<DeliveryDto>.NotFound("Artikeln finns inte.");
        }

        // Skyddar mot att saldot blir större än vad en int kan hålla
        if ((long)product.Quantity + dto.Quantity > int.MaxValue)
        {
            return ServiceResult<DeliveryDto>.Invalid("Saldot skulle bli för stort.");
        }

        product.Quantity += dto.Quantity;

        var delivery = new Delivery
        {
            Product = product,
            Quantity = dto.Quantity,
            Supplier = dto.Supplier,
            ReceivedByUserId = userId
        };

        // Historikraden kopplas till leveransen via navigeringen (Delivery = delivery)
        var history = new HistoryEntry
        {
            Product = product,
            ChangeType = StockChangeType.Delivery,
            QuantityChange = dto.Quantity,
            QuantityAfter = product.Quantity,
            Comment = string.IsNullOrWhiteSpace(dto.Supplier) ? "Inleverans" : $"Inleverans från {dto.Supplier}",
            UserId = userId,
            Delivery = delivery
        };

        _context.Deliveries.Add(delivery);
        _context.HistoryEntries.Add(history);

        // Ett SaveChanges = en transaktion: saldo, leverans och historikrad sparas ihop, eller inget (rollback)
        if (!await TrySaveAsync())
        {
            return ServiceResult<DeliveryDto>.Conflict(ConcurrencyMessage);
        }

        var userName = await _context.Users
            .Where(u => u.Id == userId)
            .Select(u => u.FullName)
            .FirstOrDefaultAsync() ?? string.Empty;

        return ServiceResult<DeliveryDto>.Ok(new DeliveryDto
        {
            Id = delivery.Id,
            ProductId = product.Id,
            ProductSku = product.Sku,
            ProductName = product.Name,
            Quantity = delivery.Quantity,
            Supplier = delivery.Supplier,
            DeliveredAt = delivery.DeliveredAt,
            ReceivedBy = userName
        });
    }

    public async Task<ServiceResult<ProductDto>> WithdrawAsync(int productId, WithdrawDto dto, string userId)
    {
        var product = await _context.Products.Include(p => p.Category).FirstOrDefaultAsync(p => p.Id == productId);
        if (product is null)
        {
            return ServiceResult<ProductDto>.NotFound("Artikeln finns inte.");
        }

        // Saldot får aldrig bli negativt
        if (dto.Quantity > product.Quantity)
        {
            return ServiceResult<ProductDto>.Invalid($"Otillräckligt saldo. I lager: {product.Quantity}.");
        }

        product.Quantity -= dto.Quantity;

        _context.HistoryEntries.Add(new HistoryEntry
        {
            Product = product,
            ChangeType = StockChangeType.Withdrawal,
            QuantityChange = -dto.Quantity,
            QuantityAfter = product.Quantity,
            Comment = dto.Comment,
            UserId = userId
        });

        // En transaktion: nytt saldo och historikrad sparas ihop, eller inget (rollback)
        if (!await TrySaveAsync())
        {
            return ServiceResult<ProductDto>.Conflict(ConcurrencyMessage);
        }

        return ServiceResult<ProductDto>.Ok(ProductDto.FromModel(product));
    }

    public async Task<ServiceResult<ProductDto>> AdjustAsync(int productId, AdjustDto dto, string userId)
    {
        var product = await _context.Products.Include(p => p.Category).FirstOrDefaultAsync(p => p.Id == productId);
        if (product is null)
        {
            return ServiceResult<ProductDto>.NotFound("Artikeln finns inte.");
        }

        if (dto.NewQuantity == product.Quantity)
        {
            return ServiceResult<ProductDto>.Invalid($"Saldot är redan {product.Quantity}. Inget att justera.");
        }

        var change = dto.NewQuantity - product.Quantity;
        product.Quantity = dto.NewQuantity;

        _context.HistoryEntries.Add(new HistoryEntry
        {
            Product = product,
            ChangeType = StockChangeType.Adjustment,
            QuantityChange = change,
            QuantityAfter = product.Quantity,
            Comment = dto.Comment,
            UserId = userId
        });

        // En transaktion: nytt saldo och historikrad sparas ihop, eller inget (rollback)
        if (!await TrySaveAsync())
        {
            return ServiceResult<ProductDto>.Conflict(ConcurrencyMessage);
        }

        return ServiceResult<ProductDto>.Ok(ProductDto.FromModel(product));
    }

    public async Task<ServiceResult<IReadOnlyList<HistoryEntryDto>>> GetHistoryAsync(
        int productId, DateOnly? from, DateOnly? to)
    {
        if (from is not null && to is not null && from > to)
        {
            return ServiceResult<IReadOnlyList<HistoryEntryDto>>.Invalid(
                "Från-datum får inte vara efter till-datum.");
        }

        if (!await _context.Products.AnyAsync(p => p.Id == productId))
        {
            return ServiceResult<IReadOnlyList<HistoryEntryDto>>.NotFound("Artikeln finns inte.");
        }

        var query = _context.HistoryEntries
            .AsNoTracking()
            .Where(h => h.ProductId == productId);

        // Från och med from, klockan 00:00 (UTC, som tiderna sparas i)
        if (from is not null)
        {
            var fromUtc = from.Value.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);
            query = query.Where(h => h.Timestamp >= fromUtc);
        }

        // Till och med to: vi tar allt som är tidigare än midnatt DAGEN EFTER, så hela dagen räknas med
        if (to is not null && to < DateOnly.MaxValue)
        {
            var toExclusiveUtc = to.Value.AddDays(1).ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);
            query = query.Where(h => h.Timestamp < toExclusiveUtc);
        }

        var rows = await query
            .OrderByDescending(h => h.Timestamp)
            .ThenByDescending(h => h.Id)
            .Select(h => new
            {
                h.Id,
                h.ChangeType,
                h.QuantityChange,
                h.QuantityAfter,
                h.Comment,
                h.Timestamp,
                UserName = h.User.FullName,
                h.DeliveryId
            })
            .ToListAsync();

        IReadOnlyList<HistoryEntryDto> result = rows.Select(r => new HistoryEntryDto
        {
            Id = r.Id,
            ChangeType = r.ChangeType.ToString(),
            QuantityChange = r.QuantityChange,
            QuantityAfter = r.QuantityAfter,
            Comment = r.Comment,
            Timestamp = r.Timestamp,
            UserName = r.UserName,
            DeliveryId = r.DeliveryId
        }).ToList();

        return ServiceResult<IReadOnlyList<HistoryEntryDto>>.Ok(result);
    }

    public async Task<IReadOnlyList<DeliveryDto>> GetDeliveriesAsync(int? productId)
    {
        var query = _context.Deliveries.AsNoTracking();

        if (productId is not null)
        {
            query = query.Where(d => d.ProductId == productId);
        }

        return await query
            .OrderByDescending(d => d.DeliveredAt)
            .ThenByDescending(d => d.Id)
            .Select(ToDeliveryDto)
            .ToListAsync();
    }

    public async Task<DeliveryDto?> GetDeliveryByIdAsync(int id)
    {
        return await _context.Deliveries
            .AsNoTracking()
            .Where(d => d.Id == id)
            .Select(ToDeliveryDto)
            .FirstOrDefaultAsync();
    }

    // Översättning från modell till DTO som EF kan göra direkt i databasfrågan
    private static readonly System.Linq.Expressions.Expression<Func<Delivery, DeliveryDto>> ToDeliveryDto =
        d => new DeliveryDto
        {
            Id = d.Id,
            ProductId = d.ProductId,
            ProductSku = d.Product.Sku,
            ProductName = d.Product.Name,
            Quantity = d.Quantity,
            Supplier = d.Supplier,
            DeliveredAt = d.DeliveredAt,
            ReceivedBy = d.ReceivedByUser.FullName
        };

    // Sparar. Returnerar false om någon annan hunnit ändra samma artikel (RowVersion skiljer sig).
    private async Task<bool> TrySaveAsync()
    {
        try
        {
            await _context.SaveChangesAsync();
            return true;
        }
        catch (DbUpdateConcurrencyException)
        {
            return false;
        }
    }
}
