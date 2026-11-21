using System.ComponentModel.DataAnnotations;

namespace Vowly.Api.Dtos.Auth;

public class RedefinirSenhaRequest
{
    [Required]
    [EmailAddress]
    public string Email { get; set; } = string.Empty;

    [Required]
    public string Token { get; set; } = string.Empty;

    [Required]
    [MinLength(8)]
    public string NovaSenha { get; set; } = string.Empty;
}