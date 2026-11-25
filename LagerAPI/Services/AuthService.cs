using LagerAPI.Data;
using LagerAPI.DTOs;
using LagerAPI.Models;
using LagerAPI.Services.Interfaces;
using Microsoft.AspNetCore.Identity;

namespace LagerAPI.Services;

public class AuthService : IAuthService
{
    // Rollerna som får användas vid registrering
    private static readonly string[] AllowedRoles = ["Admin", "Lagerpersonal"];

    private readonly UserManager<AppUser> _userManager;
    private readonly SignInManager<AppUser> _signInManager;
    private readonly AppDbContext _context;

    public AuthService(UserManager<AppUser> userManager, SignInManager<AppUser> signInManager, AppDbContext context)
    {
        _userManager = userManager;
        _signInManager = signInManager;
        _context = context;
    }

    public async Task<bool> LoginAsync(LoginDto dto)
    {
        var user = await _userManager.FindByEmailAsync(dto.Email);
        if (user is null)
        {
            return false;
        }

        // lockoutOnFailure: true = kontot låses tillfälligt efter flera felaktiga försök
        var result = await _signInManager.PasswordSignInAsync(
            user, dto.Password, isPersistent: false, lockoutOnFailure: true);

        return result.Succeeded;
    }

    public async Task LogoutAsync()
    {
        await _signInManager.SignOutAsync();
    }

    public async Task<AuthResult> RegisterAsync(RegisterDto dto)
    {
        if (!AllowedRoles.Contains(dto.Role))
        {
            return AuthResult.Fail($"Ogiltig roll. Tillåtna roller: {string.Join(", ", AllowedRoles)}.");
        }

        var user = new AppUser
        {
            UserName = dto.Email,
            Email = dto.Email,
            FullName = dto.FullName
        };

        // Transaktion: användaren och rollen sparas ihop, annars rullas allt tillbaka
        await using var transaction = await _context.Database.BeginTransactionAsync();

        var createResult = await _userManager.CreateAsync(user, dto.Password);
        if (!createResult.Succeeded)
        {
            return AuthResult.Fail(createResult.Errors.Select(e => e.Description).ToArray());
        }

        var roleResult = await _userManager.AddToRoleAsync(user, dto.Role);
        if (!roleResult.Succeeded)
        {
            // Rollback sker automatiskt när transaktionen lämnas utan Commit
            return AuthResult.Fail(roleResult.Errors.Select(e => e.Description).ToArray());
        }

        await transaction.CommitAsync();
        return AuthResult.Success();
    }

    public async Task<UserInfoDto?> GetUserInfoAsync(string userId)
    {
        var user = await _userManager.FindByIdAsync(userId);
        if (user is null)
        {
            return null;
        }

        return new UserInfoDto
        {
            Id = user.Id,
            Email = user.Email ?? string.Empty,
            FullName = user.FullName,
            Roles = await _userManager.GetRolesAsync(user)
        };
    }
}
