using System.Security.Claims;
using LagerAPI.DTOs;
using LagerAPI.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LagerAPI.Controllers;

// Saldoändringar för en artikel: uttag, justering och historik
[ApiController]
[Route("Products/{productId:int}")]
[Authorize]
public class StockController : ControllerBase
{
    private readonly IStockService _stockService;

    public StockController(IStockService stockService)
    {
        _stockService = stockService;
    }

    // POST /Products/5/withdraw
    [HttpPost("withdraw")]
    [EndpointSummary("Ta ut varor")]
    [EndpointDescription("Tar ut ett antal av en artikel ur lagret. Saldot minskar och en historikrad sparas i samma " +
                         "transaktion. Saldot får inte bli negativt, då får du 400. Alla inloggade får använda den.")]
    public async Task<ActionResult<ProductDto>> Withdraw(int productId, WithdrawDto dto)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (userId is null)
        {
            return Unauthorized();
        }

        var result = await _stockService.WithdrawAsync(productId, dto, userId);
        return result.Succeeded ? Ok(result.Value) : this.ToErrorResponse(result);
    }

    // POST /Products/5/adjust (Admin)
    [Authorize(Roles = "Admin")]
    [HttpPost("adjust")]
    [EndpointSummary("Justera saldo (Admin)")]
    [EndpointDescription("Rättar saldot manuellt, till exempel efter inventering. Ange det rätta saldot och en " +
                         "kommentar som förklarar varför. Skillnaden sparas i historiken. Bara Admin får göra detta.")]
    public async Task<ActionResult<ProductDto>> Adjust(int productId, AdjustDto dto)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (userId is null)
        {
            return Unauthorized();
        }

        var result = await _stockService.AdjustAsync(productId, dto, userId);
        return result.Succeeded ? Ok(result.Value) : this.ToErrorResponse(result);
    }

    // GET /Products/5/history
    [HttpGet("history")]
    [EndpointSummary("Visa artikelns historik")]
    [EndpointDescription("Returnerar alla saldoändringar för en artikel, nyast först: upplagd, leveranser, uttag och " +
                         "justeringar, med saldo efter ändringen och vem som gjorde den. Alla inloggade får använda den.")]
    public async Task<ActionResult<IReadOnlyList<HistoryEntryDto>>> GetHistory(int productId)
    {
        var result = await _stockService.GetHistoryAsync(productId);
        return result.Succeeded ? Ok(result.Value) : this.ToErrorResponse(result);
    }
}
