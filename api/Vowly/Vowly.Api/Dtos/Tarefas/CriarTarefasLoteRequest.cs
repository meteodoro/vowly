using System.ComponentModel.DataAnnotations;

namespace Vowly.Api.Dtos.Tarefas;

public class CriarTarefasLoteRequest
{
    [Required]
    [MinLength(1)]
    [MaxLength(100)]
    public List<NovaTarefaLote> Tarefas { get; set; } = new();
}