namespace Vowly.Api.Dtos.Parcelas;

public class ParcelaDoMesResponse
{
    public int Id { get; set; }
    public int DespesaId { get; set; }
    public string DespesaDescricao { get; set; } = string.Empty;
    public string CategoriaNome { get; set; } = string.Empty;
    public int Numero { get; set; }
    public int TotalParcelas { get; set; }
    public decimal Valor { get; set; }
    public DateOnly DataVencimento { get; set; }
    public DateOnly? DataPagamento { get; set; }
    public bool Paga { get; set; }
}