using System.Security.Claims;
using LagerAPI.DTOs;
using LagerAPI.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LagerAPI.Controllers;

// Alla inloggade (Admin och Lagerpersonal) får ta emot och läsa leveranser
[ApiController]
[Route("[controller]")]
[Authorize]
public class DeliveriesController : ControllerBase
{
    private readonly IStockService _stockService;

    public DeliveriesController(IStockService stockService)
    {
        _stockService = stockService;
    }

    // GET /Deliveries?productId=1
    [HttpGet]
    [EndpointSummary("Lista leveranser")]
    [EndpointDescription("Returnerar alla leveranser, nyast först. Alla inloggade får använda den. " +
                         "Med productId visas bara leveranser av den artikeln.")]
    public async Task<ActionResult<IReadOnlyList<DeliveryDto>>> GetAll(int? productId)
    {
        return Ok(await _stockService.GetDeliveriesAsync(productId));
    }

    // GET /Deliveries/5
    [HttpGet("{id:int}")]
    [EndpointSummary("Hämta en leverans")]
    [EndpointDescription("Returnerar en leverans med givet id. Alla inloggade får använda den.")]
    public async Task<ActionResult<DeliveryDto>> GetById(int id)
    {
        var delivery = await _stockService.GetDeliveryByIdAsync(id);
        return delivery is null ? NotFound() : Ok(delivery);
    }

    // POST /Deliveries
    [HttpPost]
    [EndpointSummary("Ta emot leverans")]
    [EndpointDescription("Registrerar en inleverans av en artikel. Saldot ökar med det levererade antalet. " +
                         "Leveransen och en historikrad sparas tillsammans med saldot i samma transaktion. " +
                         "Alla inloggade får använda den.")]
    public async Task<ActionResult<DeliveryDto>> Create(CreateDeliveryDto dto)
    {
        // Vem som tog emot leveransen (sparas på leveransen och i historiken)
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (userId is null)
        {
            return Unauthorized();
        }

        var result = await _stockService.ReceiveDeliveryAsync(dto, userId);
        if (!result.Succeeded)
        {
            return this.ToErrorResponse(result);
        }

        return CreatedAtAction(nameof(GetById), new { id = result.Value!.Id }, result.Value);
    }
}
