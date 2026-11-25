namespace LagerAPI.Services;

// Vilken typ av fel en tjänst kan svara med (controllern översätter till statuskod)
public enum ServiceError
{
    None,
    NotFound,   // 404
    Conflict    // 409, t.ex. dubblett eller samtidig ändring
}

// Resultat från en tjänst: antingen ett värde eller ett fel med meddelande
public record ServiceResult<T>(T? Value, ServiceError Error = ServiceError.None, string? Message = null)
{
    public bool Succeeded => Error == ServiceError.None;

    public static ServiceResult<T> Ok(T value) => new(value);
    public static ServiceResult<T> NotFound(string message) => new(default, ServiceError.NotFound, message);
    public static ServiceResult<T> Conflict(string message) => new(default, ServiceError.Conflict, message);
}
