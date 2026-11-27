using LagerAPI.DTOs;
using LagerAPI.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LagerAPI.Controllers;

// Alla inloggade får se kategorierna (används för filter och i artikelformulär). Bara Admin får skapa nya.
[ApiController]
[Route("[controller]")]
[Authorize]
public class CategoriesController : ControllerBase
{
    private readonly ICategoryService _categoryService;

    public CategoriesController(ICategoryService categoryService)
    {
        _categoryService = categoryService;
    }

    // GET /Categories
    [HttpGet]
    [EndpointSummary("Lista kategorier")]
    [EndpointDescription("Returnerar alla kategorier sorterade på namn. Alla inloggade får använda den. " +
                         "Använd id:t som categoryId när du filtrerar artiklar eller skapar och ändrar en artikel.")]
    public async Task<ActionResult<IReadOnlyList<CategoryDto>>> GetAll()
    {
        return Ok(await _categoryService.GetAllAsync());
    }

    // POST /Categories (Admin)
    [Authorize(Roles = "Admin")]
    [HttpPost]
    [EndpointSummary("Skapa kategori (Admin)")]
    [EndpointDescription("Skapar en ny kategori. Bara Admin får göra detta. Namnet måste vara unikt, och stora " +
                         "och små bokstäver spelar ingen roll. Finns namnet redan får du 409.")]
    public async Task<ActionResult<CategoryDto>> Create(CreateCategoryDto dto)
    {
        var result = await _categoryService.CreateAsync(dto);
        return result.Succeeded
            ? StatusCode(StatusCodes.Status201Created, result.Value)
            : this.ToErrorResponse(result);
    }
}
