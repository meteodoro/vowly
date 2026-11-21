using System.ComponentModel.DataAnnotations;

namespace Vowly.Api.Dtos.Auth;

public class EsqueciSenhaRequest
{
    [Required]
    [EmailAddress]
    public string Email { get; set; } = string.Empty;
}