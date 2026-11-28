using System.ComponentModel.DataAnnotations;

namespace Vowly.Api.Dtos.Auth;

public class RegistrarRequest
{
    [Required]
    [StringLength(60, MinimumLength = 2)]
    public string Nome { get; set; } = string.Empty;

    [Required]
    [EmailAddress]
    public string Email { get; set; } = string.Empty;

    [Required]
    [MinLength(8)]
    public string Senha { get; set; } = string.Empty;
}