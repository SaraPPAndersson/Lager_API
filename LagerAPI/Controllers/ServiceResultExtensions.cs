using LagerAPI.Services;
using Microsoft.AspNetCore.Mvc;

namespace LagerAPI.Controllers;

// Delad hjälpmetod: översätter ett tjänstefel till rätt statuskod i alla controllers
public static class ServiceResultExtensions
{
    public static ActionResult ToErrorResponse<T>(this ControllerBase controller, ServiceResult<T> result) =>
        result.Error switch
        {
            ServiceError.NotFound => controller.NotFound(new { message = result.Message }),
            ServiceError.Conflict => controller.Conflict(new { message = result.Message }),
            _ => controller.BadRequest(new { message = result.Message })
        };
}
