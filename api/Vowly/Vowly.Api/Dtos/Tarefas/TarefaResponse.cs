namespace Vowly.Api.Dtos.Tarefas;

public class TarefaResponse
{
    public int Id { get; set; }
    public string Titulo { get; set; } = string.Empty;
    public DateOnly? Prazo { get; set; }
    public string? Responsavel { get; set; }
    public bool Concluida { get; set; }
    public string? Etapa { get; set; }
}