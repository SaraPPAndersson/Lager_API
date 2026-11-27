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
        await SeedAdminAsync(services, context);
        await SeedCategoriesAsync(context);
        await SeedProductsAsync(context);
        await AssignCategoriesAsync(context);
    }

    // Skapar kategorier om tabellen är tom
    private static async Task SeedCategoriesAsync(AppDbContext context)
    {
        if (await context.Categories.AnyAsync())
        {
            return;
        }

        context.Categories.AddRange(
            new Category { Name = "Verktyg" },
            new Category { Name = "Fästmaterial" },
            new Category { Name = "Målning" },
            new Category { Name = "Arbetskläder" },
            new Category { Name = "Belysning" }
        );

        // Ett SaveChanges = en transaktion: alla kategorier sparas eller ingen (rollback vid fel)
        await context.SaveChangesAsync();
    }

    // Sätter kategori på testartiklarna som saknar kategori (även de som redan fanns i databasen).
    // Artiklar som redan har en kategori lämnas som de är.
    private static async Task AssignCategoriesAsync(AppDbContext context)
    {
        var categoryBySku = new Dictionary<string, string>
        {
            ["SKR-001"] = "Fästmaterial",
            ["SPI-002"] = "Fästmaterial",
            ["HAM-003"] = "Verktyg",
            ["BOR-004"] = "Verktyg",
            ["MAL-005"] = "Målning",
            ["PEN-006"] = "Målning",
            ["HAN-007"] = "Arbetskläder",
            ["LAM-008"] = "Belysning"
        };

        var categories = await context.Categories.ToDictionaryAsync(c => c.Name);
        var products = await context.Products
            .Where(p => p.CategoryId == null && categoryBySku.Keys.Contains(p.Sku))
            .ToListAsync();

        foreach (var product in products)
        {
            if (categories.TryGetValue(categoryBySku[product.Sku], out var category))
            {
                product.Category = category;
            }
        }

        if (products.Count > 0)
        {
            // Ett SaveChanges = en transaktion: alla ändringar sparas eller ingen (rollback vid fel)
            await context.SaveChangesAsync();
        }
    }

    // Skapar första Admin från user secrets (SeedAdmin:Email och SeedAdmin:Password).
    // Saknas de hoppas det över, så lösenordet hamnar aldrig i koden.
    private static async Task SeedAdminAsync(IServiceProvider services, AppDbContext context)
    {
        var config = services.GetRequiredService<IConfiguration>();
        var userManager = services.GetRequiredService<UserManager<AppUser>>();
        var logger = services.GetRequiredService<ILoggerFactory>().CreateLogger(nameof(DbSeeder));

        var email = config["SeedAdmin:Email"];
        var password = config["SeedAdmin:Password"];

        if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(password))
        {
            logger.LogWarning("SeedAdmin:Email/Password saknas i user secrets - ingen Admin skapades.");
            return;
        }

        // Finns användaren redan gör vi inget
        if (await userManager.FindByEmailAsync(email) is not null)
        {
            return;
        }

        var admin = new AppUser { UserName = email, Email = email, FullName = "Admin" };

        // Transaktion: användaren och rollen sparas ihop, annars rollback
        await using var transaction = await context.Database.BeginTransactionAsync();

        var createResult = await userManager.CreateAsync(admin, password);
        if (!createResult.Succeeded)
        {
            logger.LogError("Kunde inte skapa Admin: {Errors}",
                string.Join("; ", createResult.Errors.Select(e => e.Description)));
            return;
        }

        var roleResult = await userManager.AddToRoleAsync(admin, "Admin");
        if (!roleResult.Succeeded)
        {
            logger.LogError("Kunde inte ge Admin-rollen: {Errors}",
                string.Join("; ", roleResult.Errors.Select(e => e.Description)));
            return;
        }

        await transaction.CommitAsync();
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
