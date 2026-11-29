using System.ComponentModel.DataAnnotations;

namespace Vowly.Api.Dtos.Tarefas;

public class NovaTarefaLote
{
    [Required]
    [StringLength(120)]
    public string Titulo { get; set; } = string.Empty;

    public DateOnly? Prazo { get; set; }

    [StringLength(40)]
    public string? Etapa { get; set; }
}