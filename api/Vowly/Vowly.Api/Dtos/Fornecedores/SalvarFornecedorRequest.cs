using System.ComponentModel.DataAnnotations;
using Vowly.Api.Enums;

namespace Vowly.Api.Dtos.Fornecedores;

public class SalvarFornecedorRequest
{
    [Required]
    [StringLength(100)]
    public string Nome { get; set; } = string.Empty;

    [Required]
    [StringLength(60)]
    public string Servico { get; set; } = string.Empty;

    public StatusFornecedor Status { get; set; } = StatusFornecedor.Cotando;

    [StringLength(100)]
    public string? Contato { get; set; }

    [StringLength(20)]
    public string? Telefone { get; set; }

    [StringLength(120)]
    [EmailAddress]
    public string? Email { get; set; }

    [StringLength(500)]
    public string? Observacoes { get; set; }

    [Range(0, 999_999_999.99)]
    public decimal? ValorOrcado { get; set; }

    [StringLength(120)]
    public string? CondicoesPagamento { get; set; }

    // Até 10 itens de até 100 caracteres cada (conferido no service)
    public List<string> Pros { get; set; } = new();
    public List<string> Contras { get; set; } = new();
}