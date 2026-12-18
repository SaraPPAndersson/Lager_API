# LagerAPI

A warehouse inventory REST API built with ASP.NET Core (.NET 10), EF Core and SQL Server, with a React + TypeScript frontend.
Users log in with cookie-based ASP.NET Core Identity, and there are two roles: **Admin** and **Lagerpersonal** (warehouse staff).

> Practice project made to learn ASP.NET Core, EF Core and React. Not intended for production use, and all data is fictional.

## Features

- Cookie login/logout with ASP.NET Core Identity (no JWT)
- Role-based access: `Admin` and `Lagerpersonal`
- Products (articles) with SKU, minimum stock and storage location
- Categories: filter products by category, and Admin can create new categories
- Deliveries, withdrawals and manual stock adjustments
- Full stock history per product, filterable by date range
- Every stock change and its history row are saved in one transaction
- Optimistic concurrency: two people changing the same product at once cannot overwrite each other
- Swagger UI in Development
- CORS with credentials, so a separate frontend (for example React) can use the login cookie
- Seed data (fake products and an admin user) in Development only

## Requirements

- [.NET 10 SDK](https://dotnet.microsoft.com/download)
- SQL Server (a default local instance is assumed in the examples)
- The EF Core CLI tool: `dotnet tool install --global dotnet-ef`

## Getting started

Run all commands from the repository root unless stated otherwise.

### 1. Configure user secrets

Secrets are never stored in the code or in `appsettings.json`. Set them with
[user secrets](https://learn.microsoft.com/aspnet/core/security/app-secrets) from the `LagerAPI` project folder:

```powershell
cd LagerAPI
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "<your connection string>"
dotnet user-secrets set "SeedAdmin:Email" "<admin email>"
dotnet user-secrets set "SeedAdmin:Password" "<admin password>"
cd ..
```

Example connection string for a local default instance:
`Server=localhost;Database=LagerApiDev;Trusted_Connection=True;TrustServerCertificate=True`

The admin password must meet the Identity rules (at least one digit, one uppercase and one lowercase letter, and one special character).

### 2. Create the database

```powershell
dotnet ef database update --project LagerAPI
```

### 3. Run the API

```powershell
dotnet run --project LagerAPI --launch-profile https
```

- Swagger UI: `https://localhost:7065/swagger`
- OpenAPI document (Development only): `https://localhost:7065/openapi/v1.json`

On startup in Development the app creates the roles, the admin user from your secrets and eight fictional products.
Nothing is seeded outside Development.

## Frontend

The React + TypeScript frontend (Vite) lives in `LagerFrontend/`. It has a login page and a products page with:

- search, a low-stock filter and a category filter
- stat cards and a card for registering a delivery
- withdrawing items and viewing the stock history of a product
- Admin only: create and edit products, adjust stock after a count, and create new users

```powershell
cd LagerFrontend
npm install
npm run dev
```

Start the API first (see above), then open `http://localhost:5173`.

**Dev proxy:** in development the browser only talks to the Vite server. `vite.config.ts` forwards `/Auth`, `/Products`, `/Deliveries` and `/Categories` to the API (`https://localhost:7065` by default, change it with the `VITE_API_TARGET` environment variable).
This keeps everything on one origin, which is needed for the login cookie: the cookie is not sent between `http://localhost:5173` and `https://localhost:7065`, because browsers treat different protocols as different sites.
Restart `npm run dev` after changing `vite.config.ts`.

For a production build, set `VITE_API_URL` to the real API address and add the frontend origin to `Cors:AllowedOrigins`.

## Endpoints

| Method | Route | Access | Description |
|---|---|---|---|
| POST | `/Auth/login` | Anyone | Log in (sets the auth cookie) |
| POST | `/Auth/logout` | Logged in | Log out |
| GET | `/Auth/me` | Logged in | Current user and roles |
| POST | `/Auth/register` | Admin | Create a new user with a role |
| GET | `/Products` | Logged in | List products (`?search=`, `?lowStock=true` and `?categoryId=`) |
| GET | `/Products/{id}` | Logged in | Get one product |
| POST | `/Products` | Admin | Create a product |
| PUT | `/Products/{id}` | Admin | Update a product (needs `rowVersion`) |
| GET | `/Categories` | Logged in | List categories |
| POST | `/Categories` | Admin | Create a category |
| GET | `/Deliveries` | Logged in | List deliveries (`?productId=`) |
| GET | `/Deliveries/{id}` | Logged in | Get one delivery |
| POST | `/Deliveries` | Logged in | Receive a delivery (stock goes up) |
| POST | `/Products/{id}/withdraw` | Logged in | Withdraw items (stock can never go below 0) |
| POST | `/Products/{id}/adjust` | Admin | Correct stock after an inventory count |
| GET | `/Products/{id}/history` | Logged in | Stock history, newest first (`?from=` and `?to=`) |

The history filter takes dates as `yyyy-MM-dd`. Both days are included, and you can use only `from`, only `to`, or both.
Days are counted in UTC. If `from` is after `to` the API returns `400`.

`LagerAPI/LagerAPI.http` contains ready-made example requests.

## Transactions and concurrency

- Each stock change (delivery, withdrawal, adjustment, product creation) saves the new quantity and its history row with a single `SaveChanges`, which EF Core runs in one database transaction. If anything fails, everything is rolled back.
- `Product` has a `RowVersion` (`[Timestamp]`). If someone else changed the product after you read it, the save is rejected with `409 Conflict` and nothing is saved. Read the product again and retry.

## Project structure

```
LagerAPI/
  Controllers/   HTTP endpoints
  Services/      Business logic (with Interfaces/)
  Data/          AppDbContext, migrations and seeding
  Models/        Product, Category, Delivery, HistoryEntry, AppUser
  DTOs/          Request and response objects

LagerFrontend/src/
  api-clients/   Calls to the backend
  auth/          Login state (AuthProvider and useAuth)
  components/    Reusable parts (app shell, dialogs, stat cards)
  models/        TypeScript types for the data
  pages/         Whole pages (login, products)
  styles/        CSS split into base, components, layout and pages
```

## Notes

- There is no test project yet.
- CORS is enabled for the origins listed in `Cors:AllowedOrigins` (`appsettings.Development.json` allows `http://localhost:5173`, the default Vite address). Credentials are allowed so the login cookie works: use `credentials: "include"` in `fetch` (or `withCredentials: true` in axios). For production, add the real frontend origin to `Cors:AllowedOrigins`; if the frontend and API are on different sites, the cookie also needs `SameSite=None; Secure`.
