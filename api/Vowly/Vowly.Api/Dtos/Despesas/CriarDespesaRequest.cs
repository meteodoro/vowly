using System.ComponentModel.DataAnnotations;
using Vowly.Api.Enums;

namespace Vowly.Api.Dtos.Despesas;

public class CriarDespesaRequest
{
    [Required]
    [MaxLength(150)]
    public string Descricao { get; set; } = string.Empty;

    [Range(0.01, 999999999.99, ErrorMessage = "O valor deve ser maior que zero.")]
    public decimal ValorTotal { get; set; }

    [MaxLength(500)]
    public string? Observacoes { get; set; }

    [Range(1, int.MaxValue, ErrorMessage = "Informe a categoria.")]
    public int CategoriaId { get; set; }

    public int? FornecedorId { get; set; }

    // À vista = 1 parcela. Toda despesa nova nasce com suas parcelas.
    [Range(1, 60, ErrorMessage = "A quantidade de parcelas deve ficar entre 1 e 60.")]
    public int QuantidadeParcelas { get; set; } = 1;

    // Vencimento da 1ª parcela (nas demais, +1 mês cada)
    public required DateOnly PrimeiroVencimento { get; set; }

    // Só vale para despesa à vista (APagar ou Paga). Parcelada começa sempre como APagar no pedido.
    [EnumDataType(typeof(StatusDespesa))]
    public StatusDespesa Status { get; set; } = StatusDespesa.APagar;
}