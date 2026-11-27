using LagerAPI.Data;
using LagerAPI.Models;
using LagerAPI.Services;
using LagerAPI.Services.Interfaces;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

// Läser connection string från user secrets (aldrig från koden)
var connectionString = builder.Configuration.GetConnectionString("DefaultConnection")
    ?? throw new InvalidOperationException(
        "Connection string 'DefaultConnection' saknas. Lägg till den med dotnet user-secrets.");

// Databasen: AppDbContext kopplas till SQL Server
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlServer(connectionString));

// Identity: användare (AppUser) och roller, sparade i databasen via AppDbContext
builder.Services.AddIdentity<AppUser, IdentityRole>()
    .AddEntityFrameworkStores<AppDbContext>()
    .AddDefaultTokenProviders();

// Ett API ska svara med statuskod, inte skicka vidare till en inloggningssida
builder.Services.ConfigureApplicationCookie(options =>
{
    options.Events.OnRedirectToLogin = context =>
    {
        context.Response.StatusCode = StatusCodes.Status401Unauthorized; // inte inloggad
        return Task.CompletedTask;
    };
    options.Events.OnRedirectToAccessDenied = context =>
    {
        context.Response.StatusCode = StatusCodes.Status403Forbidden; // fel roll
        return Task.CompletedTask;
    };
});

// Våra egna tjänster
builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<IProductService, ProductService>();
builder.Services.AddScoped<IStockService, StockService>();
builder.Services.AddScoped<ICategoryService, CategoryService>();

// CORS: vilka frontend-adresser som får anropa API:et läses från konfigurationen (Cors:AllowedOrigins).
// AllowCredentials krävs för att webbläsaren ska skicka med inloggningskakan, och då måste adresserna vara uttryckliga.
var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? [];
builder.Services.AddCors(options =>
{
    options.AddPolicy("Frontend", policy =>
        policy.WithOrigins(allowedOrigins)
              .AllowAnyHeader()
              .AllowAnyMethod()
              .AllowCredentials());
});

builder.Services.AddControllers();
// Learn more about configuring OpenAPI at https://aka.ms/aspnet/openapi
builder.Services.AddOpenApi();

var app = builder.Build();

// Configure the HTTP request pipeline.

// Omdirigering till https först, så att Swagger-sidan och OpenAPI-dokumentet ligger på samma adress
// (annars blockerar webbläsaren hämtningen av /openapi/v1.json)
app.UseHttpsRedirection();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();

    // Swagger UI på /swagger, läser det inbyggda OpenAPI-dokumentet
    app.UseSwaggerUI(options =>
    {
        options.SwaggerEndpoint("/openapi/v1.json", "LagerAPI v1");
        options.RoutePrefix = "swagger";
    });

    // Fyll databasen med testdata (roller och påhittade artiklar), bara i Development
    using var scope = app.Services.CreateScope();
    await DbSeeder.SeedAsync(scope.ServiceProvider);
}

// CORS före inloggningen, så att förfrågningar från frontenden (och preflight) släpps igenom
app.UseCors("Frontend");

// Authentication först (vem är du?), sedan Authorization (får du?)
app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

app.Run();
