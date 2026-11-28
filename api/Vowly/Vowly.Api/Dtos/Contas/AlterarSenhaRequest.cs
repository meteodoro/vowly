using System.ComponentModel.DataAnnotations;

namespace Vowly.Api.Dtos.Contas;

public class AlterarSenhaRequest
{
    [Required]
    public string SenhaAtual { get; set; } = string.Empty;

    [Required]
    [MinLength(8)]
    public string NovaSenha { get; set; } = string.Empty;
}