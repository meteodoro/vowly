using Vowly.Api.Enums;

namespace Vowly.Api.Models;

public class Fornecedor
{
    public int Id { get; set; }
    public string Nome { get; set; } = string.Empty;

    // Nome da categoria do serviço (ex.: "Buffet"). Texto, sem vínculo com a tabela de categorias.
    public string Servico { get; set; } = string.Empty;
    public StatusFornecedor Status { get; set; } = StatusFornecedor.Cotando;
    public string? Contato { get; set; }
    public string? Telefone { get; set; }
    public string? Email { get; set; }
    public string? Observacoes { get; set; }
    public decimal? ValorOrcado { get; set; }
    public string? CondicoesPagamento { get; set; }

    // No Postgres viram colunas de lista (text[])
    public List<string> Pros { get; set; } = new();
    public List<string> Contras { get; set; } = new();

    public int CasamentoId { get; set; }
    public Casamento Casamento { get; set; } = null!;

    public List<Despesa> Despesas { get; set; } = new();
    
    public List<DocumentoFornecedor> Documentos { get; set; } = new();

}