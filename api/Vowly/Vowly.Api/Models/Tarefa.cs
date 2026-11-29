namespace Vowly.Api.Models;

public class Tarefa
{
    public int Id { get; set; }
    public string Titulo { get; set; } = string.Empty;
    public DateOnly? Prazo { get; set; }
    public bool Concluida { get; set; }
    public string? Responsavel { get; set; }

    // Id da etapa do checklist pronto (ex.: "contratacoes"); null = "Outras tarefas"
    public string? Etapa { get; set; }

    public int CasamentoId { get; set; }
    public Casamento Casamento { get; set; } = null!;
}