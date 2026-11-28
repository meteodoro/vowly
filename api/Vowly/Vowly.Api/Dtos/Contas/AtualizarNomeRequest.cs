using System.ComponentModel.DataAnnotations;

namespace Vowly.Api.Dtos.Contas;

public class AtualizarNomeRequest
{
    [Required]
    [StringLength(60, MinimumLength = 2)]
    public string Nome { get; set; } = string.Empty;
}