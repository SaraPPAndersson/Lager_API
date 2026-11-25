using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Identity;

namespace LagerAPI.Models;

// Användare i systemet. IdentityUser har redan Id, UserName, Email, PasswordHash m.m.
// Roller (Admin, Lagerpersonal) hanteras av Identity, inte som en egenskap här.
public class AppUser : IdentityUser
{
    // Visningsnamn, t.ex. i historiken ("Inlevererat av ...")
    [MaxLength(100)]
    public string FullName { get; set; } = string.Empty;

    // Navigering: leveranser och historikrader som användaren har skapat
    public ICollection<Delivery> Deliveries { get; set; } = new List<Delivery>();
    public ICollection<HistoryEntry> HistoryEntries { get; set; } = new List<HistoryEntry>();
}
