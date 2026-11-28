using Vowly.Api.Enums;

namespace Vowly.Api.Dtos.Dashboard;

public class ResumoFinanceiroResponse
{
    public decimal OrcamentoTotal { get; set; }
    public decimal Comprometido { get; set; }
    public decimal Pago { get; set; }
    public decimal APagar { get; set; }
    public decimal EmPagamento { get; set; }
    public decimal NaoIniciado { get; set; }
    public decimal Saldo { get; set; }
    public decimal Percentual { get; set; }
    public NivelAlerta Alerta { get; set; }
    public List<GastoCategoriaResponse> PorCategoria { get; set; } = new();
}

public class GastoCategoriaResponse
{
    public int CategoriaId { get; set; }
    public string Nome { get; set; } = string.Empty;
    public decimal Valor { get; set; }
}