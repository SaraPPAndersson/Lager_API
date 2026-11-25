using LagerAPI.DTOs;

namespace LagerAPI.Services.Interfaces;

// Resultat från en åtgärd: lyckades det, och vilka fel i så fall
public record AuthResult(bool Succeeded, IReadOnlyList<string> Errors)
{
    public static AuthResult Success() => new(true, []);
    public static AuthResult Fail(params string[] errors) => new(false, errors);
}

public interface IAuthService
{
    // Loggar in användaren (sätter cookie). Returnerar false vid fel e-post/lösenord eller låst konto.
    Task<bool> LoginAsync(LoginDto dto);

    Task LogoutAsync();

    // Skapar en ny användare med en roll
    Task<AuthResult> RegisterAsync(RegisterDto dto);

    // Hämtar info om en inloggad användare
    Task<UserInfoDto?> GetUserInfoAsync(string userId);
}
