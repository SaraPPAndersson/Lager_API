using LagerAPI.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace LagerAPI.Data;

// Fyller databasen med testdata. Anropas bara i Development.
public static class DbSeeder
{
    public static async Task SeedAsync(IServiceProvider services)
    {
        var context = services.GetRequiredService<AppDbContext>();
        var roleManager = services.GetRequiredService<RoleManager<IdentityRole>>();

        await SeedRolesAsync(roleManager);
        await SeedProductsAsync(context);
    }

    // Skapar rollerna om de inte redan finns
    private static async Task SeedRolesAsync(RoleManager<IdentityRole> roleManager)
    {
        string[] roles = ["Admin", "Lagerpersonal"];

        foreach (var role in roles)
        {
            if (!await roleManager.RoleExistsAsync(role))
            {
                await roleManager.CreateAsync(new IdentityRole(role));
            }
        }
    }

    // Skapar påhittade artiklar om tabellen är tom (så vi inte får dubbletter)
    private static async Task SeedProductsAsync(AppDbContext context)
    {
        if (await context.Products.AnyAsync())
        {
            return;
        }

        context.Products.AddRange(
            new Product { Sku = "SKR-001", Name = "Skruv 4x40 mm (100-pack)", Description = "Förzinkad träskruv", Quantity = 120, MinimumStock = 30, Location = "Hylla A1" },
            new Product { Sku = "SPI-002", Name = "Spik 75 mm (1 kg)", Description = "Rundspik för bygg", Quantity = 45, MinimumStock = 20, Location = "Hylla A2" },
            new Product { Sku = "HAM-003", Name = "Hammare 500 g", Description = "Snickarhammare med träskaft", Quantity = 15, MinimumStock = 5, Location = "Hylla B1" },
            new Product { Sku = "BOR-004", Name = "Borrmaskin 18 V", Description = "Batteridriven, inkl. laddare", Quantity = 8, MinimumStock = 3, Location = "Hylla B2" },
            new Product { Sku = "MAL-005", Name = "Väggfärg vit 10 L", Description = "Matt innerväggsfärg", Quantity = 22, MinimumStock = 10, Location = "Hylla C1" },
            new Product { Sku = "PEN-006", Name = "Målarpensel 50 mm", Description = "Plattpensel med syntetborst", Quantity = 4, MinimumStock = 10, Location = "Hylla C2" }, // under minimisaldo, bra för test
            new Product { Sku = "HAN-007", Name = "Arbetshandskar stl 9", Description = "Läderhandskar", Quantity = 60, MinimumStock = 15, Location = "Hylla D1" },
            new Product { Sku = "LAM-008", Name = "Arbetslampa LED", Description = "Uppladdningsbar", Quantity = 0, MinimumStock = 5, Location = "Hylla D2" } // slut i lager
        );

        // Ett SaveChanges = en transaktion: alla artiklar sparas eller ingen (rollback vid fel)
        await context.SaveChangesAsync();
    }
}
