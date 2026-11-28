using Vowly.Api.Enums;
using Vowly.Api.Repositories.Despesas;

namespace Vowly.Api.Services.Dashboard;

public record GastoCategoria(int CategoriaId, string Nome, decimal Valor);

public record ResumoFinanceiro(
    decimal OrcamentoTotal,
    decimal Comprometido,
    decimal Pago,
    decimal APagar,
    decimal EmPagamento,
    decimal NaoIniciado,
    decimal Saldo,
    decimal Percentual,
    NivelAlerta Alerta,
    IReadOnlyList<GastoCategoria> PorCategoria);

public class ResumoFinanceiroCalculadora
{
    public const decimal PercentualAlerta = 90m;

    public static ResumoFinanceiro Calcular(decimal orcamentoTotal, IEnumerable<DespesaResumo> despesas)
    {
        var lista = despesas.ToList();
        var comprometido = lista.Sum(d => d.ValorTotal);

        var pago = lista.Sum(PagoDa);

        var aPagar = comprometido - pago;

        // "Em pagamento": o que falta pagar das despesas já iniciadas (status EmPagamento).
        // "Não iniciado": o resto do que falta pagar.
        var emPagamento = lista
            .Where(d => d.EmPagamento)
            .Sum(d => Math.Max(0m, d.ValorTotal - PagoDa(d)));
        var naoIniciado = Math.Max(0m, aPagar - emPagamento);

        var saldo = orcamentoTotal - comprometido;

        // Gastos agrupados por categoria (maior primeiro). Só entram categorias com gasto.
        var porCategoria = lista
            .GroupBy(d => new { d.CategoriaId, d.CategoriaNome })
            .Select(g => new GastoCategoria(g.Key.CategoriaId, g.Key.CategoriaNome, g.Sum(d => d.ValorTotal)))
            .Where(c => c.Valor > 0)
            .OrderByDescending(c => c.Valor)
            .ThenBy(c => c.Nome)
            .ToList();

        decimal percentual;
        NivelAlerta alerta;

        if (orcamentoTotal <= 0)
        {
            percentual = 0m;
            alerta = comprometido > 0
                ? NivelAlerta.Estourado
                : NivelAlerta.Normal;
        }
        else
        {
            percentual = Math.Round(comprometido / orcamentoTotal * 100m, 1, MidpointRounding.AwayFromZero);
            alerta = comprometido > orcamentoTotal
                ? NivelAlerta.Estourado
                : percentual >= PercentualAlerta ? NivelAlerta.Atencao : NivelAlerta.Normal;
        }

        return new ResumoFinanceiro(orcamentoTotal, comprometido, pago, aPagar, emPagamento, naoIniciado,
            saldo, percentual, alerta, porCategoria);
    }

    // Despesa parcelada: soma das parcelas pagas. À vista sem parcelas: tudo, se estiver paga.
    private static decimal PagoDa(DespesaResumo d) =>
        d.TemParcelas
            ? d.ValorParcelasPagas
            : d.Paga ? d.ValorTotal : 0m;
}