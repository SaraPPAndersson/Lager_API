namespace LagerAPI.Services;

// Vilken typ av fel en tjänst kan svara med (controllern översätter till statuskod)
public enum ServiceError
{
    None,
    NotFound,   // 404
    Conflict,   // 409, t.ex. dubblett eller samtidig ändring
    Invalid     // 400, t.ex. för stort uttag
}

// Resultat från en tjänst: antingen ett värde eller ett fel med meddelande
public record ServiceResult<T>(T? Value, ServiceError Error = ServiceError.None, string? Message = null)
{
    public bool Succeeded => Error == ServiceError.None;

    public static ServiceResult<T> Ok(T value) => new(value);
    public static ServiceResult<T> NotFound(string message) => new(default, ServiceError.NotFound, message);
    public static ServiceResult<T> Conflict(string message) => new(default, ServiceError.Conflict, message);
    public static ServiceResult<T> Invalid(string message) => new(default, ServiceError.Invalid, message);
}
