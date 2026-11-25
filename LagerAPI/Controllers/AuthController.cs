using System.Security.Claims;
using LagerAPI.DTOs;
using LagerAPI.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LagerAPI.Controllers;

[ApiController]
[Route("[controller]")]
public class AuthController : ControllerBase
{
    private readonly IAuthService _authService;

    public AuthController(IAuthService authService)
    {
        _authService = authService;
    }

    // POST /auth/login - loggar in och sätter inloggningscookien
    [HttpPost("login")]
    public async Task<IActionResult> Login(LoginDto dto)
    {
        var success = await _authService.LoginAsync(dto);

        // Samma svar oavsett om e-post eller lösenord var fel (avslöjar inte vilka konton som finns)
        return success ? Ok() : Unauthorized(new { message = "Fel e-post eller lösenord." });
    }

    // POST /auth/logout - tar bort inloggningscookien
    [Authorize]
    [HttpPost("logout")]
    public async Task<IActionResult> Logout()
    {
        await _authService.LogoutAsync();
        return NoContent();
    }

    // GET /auth/me - visar vem som är inloggad
    [Authorize]
    [HttpGet("me")]
    public async Task<ActionResult<UserInfoDto>> Me()
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (userId is null)
        {
            return Unauthorized();
        }

        var info = await _authService.GetUserInfoAsync(userId);
        return info is null ? Unauthorized() : Ok(info);
    }

    // POST /auth/register - bara Admin får skapa nya användare
    [Authorize(Roles = "Admin")]
    [HttpPost("register")]
    public async Task<IActionResult> Register(RegisterDto dto)
    {
        var result = await _authService.RegisterAsync(dto);

        return result.Succeeded
            ? StatusCode(StatusCodes.Status201Created)
            : BadRequest(new { errors = result.Errors });
    }
}
