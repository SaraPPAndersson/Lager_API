using System.ComponentModel.DataAnnotations;

namespace LagerAPI.DTOs;

// Data som en Admin skickar in för att skapa en ny användare
public class RegisterDto
{
    [Required, EmailAddress]
    public string Email { get; set; } = string.Empty;

    [Required, MaxLength(100)]
    public string FullName { get; set; } = string.Empty;

    // Lösenordsreglerna (längd, siffra, versal m.m.) kontrolleras av Identity
    [Required]
    public string Password { get; set; } = string.Empty;

    // "Admin" eller "Lagerpersonal" (kontrolleras i AuthService)
    [Required]
    public string Role { get; set; } = string.Empty;
}
