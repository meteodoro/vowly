using System.ComponentModel.DataAnnotations;

namespace Vowly.Api.Dtos.Tarefas;

public class SalvarTarefaRequest
{
    [Required]
    [StringLength(120)]
    public string Titulo { get; set; } = string.Empty;

    public DateOnly? Prazo { get; set; }

    [StringLength(60)]
    public string? Responsavel { get; set; }

    /// Id da etapa do checklist pronto; vazio/nulo = "Outras tarefas".
    [StringLength(40)]
    public string? Etapa { get; set; }
}