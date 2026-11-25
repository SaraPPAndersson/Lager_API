using System.ComponentModel.DataAnnotations;

namespace LagerAPI.DTOs;

// Data som skickas in vid inloggning
public class LoginDto
{
    [Required, EmailAddress]
    public string Email { get; set; } = string.Empty;

    [Required]
    public string Password { get; set; } = string.Empty;
}
