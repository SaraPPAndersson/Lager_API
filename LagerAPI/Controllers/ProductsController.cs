using System.Security.Claims;
using LagerAPI.DTOs;
using LagerAPI.Services;
using LagerAPI.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LagerAPI.Controllers;

// Alla inloggade (Admin och Lagerpersonal) får läsa. Bara Admin får skapa och ändra.
[ApiController]
[Route("[controller]")]
[Authorize]
public class ProductsController : ControllerBase
{
    private readonly IProductService _productService;

    public ProductsController(IProductService productService)
    {
        _productService = productService;
    }

    // GET /Products?search=skruv&lowStock=true&categoryId=2
    [HttpGet]
    [EndpointSummary("Lista artiklar")]
    [EndpointDescription("Returnerar alla artiklar sorterade på namn. Alla inloggade får använda den. " +
                         "Med search filtrerar du på del av namn eller artikelnummer. " +
                         "Med lowStock=true visas bara artiklar där saldot är under minimisaldot. " +
                         "Med categoryId visas bara artiklar i den kategorin. Filtren kan kombineras.")]
    public async Task<ActionResult<IReadOnlyList<ProductDto>>> GetAll(
        string? search, bool lowStock = false, int? categoryId = null)
    {
        return Ok(await _productService.GetAllAsync(search, lowStock, categoryId));
    }

    // GET /Products/5
    [HttpGet("{id:int}")]
    [EndpointSummary("Hämta en artikel")]
    [EndpointDescription("Returnerar en artikel med givet id. Alla inloggade får använda den. " +
                         "Svaret innehåller rowVersion, som behövs när artikeln ska ändras.")]
    public async Task<ActionResult<ProductDto>> GetById(int id)
    {
        var product = await _productService.GetByIdAsync(id);
        return product is null ? NotFound() : Ok(product);
    }

    // POST /Products (Admin)
    [Authorize(Roles = "Admin")]
    [HttpPost]
    [EndpointSummary("Skapa artikel (Admin)")]
    [EndpointDescription("Skapar en ny artikel med ett startsaldo. Bara Admin får göra detta. " +
                         "Artikelnumret måste vara unikt. En historikrad av typen Created sparas samtidigt " +
                         "i samma transaktion.")]
    public async Task<ActionResult<ProductDto>> Create(CreateProductDto dto)
    {
        // Vem som skapar artikeln (sparas i historiken)
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (userId is null)
        {
            return Unauthorized();
        }

        var result = await _productService.CreateAsync(dto, userId);
        if (!result.Succeeded)
        {
            return this.ToErrorResponse(result);
        }

        return CreatedAtAction(nameof(GetById), new { id = result.Value!.Id }, result.Value);
    }

    // PUT /Products/5 (Admin)
    [Authorize(Roles = "Admin")]
    [HttpPut("{id:int}")]
    [EndpointSummary("Ändra artikel (Admin)")]
    [EndpointDescription("Ändrar namn, beskrivning, minimisaldo och plats. Bara Admin får göra detta. " +
                         "Saldot ändras inte här. Skicka med rowVersion från artikeln du hämtade. " +
                         "Har någon annan hunnit ändra artikeln får du 409 och måste hämta den på nytt.")]
    public async Task<ActionResult<ProductDto>> Update(int id, UpdateProductDto dto)
    {
        var result = await _productService.UpdateAsync(id, dto);
        return result.Succeeded ? Ok(result.Value) : this.ToErrorResponse(result);
    }
}
