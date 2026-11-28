using System.ComponentModel.DataAnnotations;

namespace Vowly.Api.Dtos.Contas;

public class ExcluirContaRequest
{
    [Required]
    public string Senha { get; set; } = string.Empty;
}