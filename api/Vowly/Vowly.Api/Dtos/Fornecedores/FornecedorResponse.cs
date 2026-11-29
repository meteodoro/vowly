using Vowly.Api.Enums;

namespace Vowly.Api.Dtos.Fornecedores;

public class FornecedorResponse
{
    public int Id { get; set; }
    public string Nome { get; set; } = string.Empty;
    public string Servico { get; set; } = string.Empty;
    public StatusFornecedor Status { get; set; }
    public string? Contato { get; set; }
    public string? Telefone { get; set; }
    public string? Email { get; set; }
    public string? Observacoes { get; set; }
    public decimal? ValorOrcado { get; set; }
    public string? CondicoesPagamento { get; set; }
    public List<string> Pros { get; set; } = new();
    public List<string> Contras { get; set; } = new();
}