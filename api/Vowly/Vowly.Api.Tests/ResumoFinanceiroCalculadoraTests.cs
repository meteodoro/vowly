using Vowly.Api.Enums;
using Vowly.Api.Repositories.Despesas;
using Vowly.Api.Services.Dashboard;

namespace Vowly.Api.Tests;

public class ResumoFinanceiroCalculadoraTests
{
    private static DespesaResumo AVista(
        decimal valor, bool paga, int categoriaId = 1, string categoria = "Buffet") =>
        new(valor, paga, TemParcelas: false, ValorParcelasPagas: 0m,
            EmPagamento: false, CategoriaId: categoriaId, CategoriaNome: categoria);

    // Parcelada com pelo menos uma parcela paga e não quitada = status EmPagamento (como a API grava).
    private static DespesaResumo Parcelada(
        decimal valor, decimal pagoEmParcelas, bool quitada = false, int categoriaId = 1, string categoria = "Buffet") =>
        new(valor, quitada, TemParcelas: true, ValorParcelasPagas: pagoEmParcelas,
            EmPagamento: pagoEmParcelas > 0 && !quitada, CategoriaId: categoriaId, CategoriaNome: categoria);

    [Fact]
    public void SemDespesas_TudoZeradoESaldoIgualAoOrcamento()
    {
        var r = ResumoFinanceiroCalculadora.Calcular(10000m, []);

        Assert.Equal(0m, r.Comprometido);
        Assert.Equal(0m, r.Pago);
        Assert.Equal(0m, r.APagar);
        Assert.Equal(0m, r.EmPagamento);
        Assert.Equal(0m, r.NaoIniciado);
        Assert.Equal(10000m, r.Saldo);
        Assert.Equal(0m, r.Percentual);
        Assert.Equal(NivelAlerta.Normal, r.Alerta);
        Assert.Empty(r.PorCategoria);
    }

    [Fact]
    public void DespesaAVistaPaga_ContaComoPagaPeloValorTotal()
    {
        var r = ResumoFinanceiroCalculadora.Calcular(10000m, [AVista(2000m, paga: true)]);

        Assert.Equal(2000m, r.Comprometido);
        Assert.Equal(2000m, r.Pago);
        Assert.Equal(0m, r.APagar);
    }

    [Fact]
    public void DespesaAVistaAPagar_ComprometeMasNaoContaComoPaga()
    {
        var r = ResumoFinanceiroCalculadora.Calcular(10000m, [AVista(2000m, paga: false)]);

        Assert.Equal(2000m, r.Comprometido);
        Assert.Equal(0m, r.Pago);
        Assert.Equal(2000m, r.APagar);
    }

    [Fact]
    public void SoParcelas_PagoEhASomaDasParcelasPagas()
    {
        // R$ 12.000 em 3x, com uma parcela de R$ 4.000 paga
        var r = ResumoFinanceiroCalculadora.Calcular(60000m, [Parcelada(12000m, pagoEmParcelas: 4000m)]);

        Assert.Equal(12000m, r.Comprometido);
        Assert.Equal(4000m, r.Pago);
        Assert.Equal(8000m, r.APagar);
    }

    [Fact]
    public void DespesaParceladaQuitada_NaoContaEmDobro()
    {
        var r = ResumoFinanceiroCalculadora.Calcular(
            60000m, [Parcelada(12000m, pagoEmParcelas: 12000m, quitada: true)]);

        Assert.Equal(12000m, r.Comprometido);
        Assert.Equal(12000m, r.Pago);
        Assert.Equal(0m, r.APagar);
        Assert.Equal(0m, r.EmPagamento);
        Assert.Equal(0m, r.NaoIniciado);
    }

    [Fact]
    public void MisturaDeDespesas_SegueAsFormulasDaHU05()
    {
        var despesas = new[]
        {
            AVista(8000m, paga: true),
            AVista(2000m, paga: false),
            Parcelada(12000m, pagoEmParcelas: 4000m)
        };

        var r = ResumoFinanceiroCalculadora.Calcular(60000m, despesas);

        Assert.Equal(22000m, r.Comprometido);
        Assert.Equal(12000m, r.Pago);
        Assert.Equal(10000m, r.APagar);
        Assert.Equal(38000m, r.Saldo);
        Assert.Equal(36.7m, r.Percentual);
        Assert.Equal(NivelAlerta.Normal, r.Alerta);
    }

    [Fact]
    public void EmPagamento_ESoOQueFaltaDasDespesasIniciadas()
    {
        var despesas = new[]
        {
            AVista(2000m, paga: false),                  // não iniciada
            Parcelada(12000m, pagoEmParcelas: 4000m),    // iniciada: faltam 8.000
            Parcelada(6000m, pagoEmParcelas: 0m)         // parcelada sem nenhuma paga: não iniciada
        };

        var r = ResumoFinanceiroCalculadora.Calcular(60000m, despesas);

        Assert.Equal(20000m, r.Comprometido);
        Assert.Equal(4000m, r.Pago);
        Assert.Equal(16000m, r.APagar);
        Assert.Equal(8000m, r.EmPagamento);
        Assert.Equal(8000m, r.NaoIniciado);
        Assert.Equal(r.APagar, r.EmPagamento + r.NaoIniciado);
    }

    [Fact]
    public void PorCategoria_SomaPorCategoriaEOrdenaDoMaiorParaOMenor()
    {
        var despesas = new[]
        {
            AVista(1000m, paga: false, categoriaId: 2, categoria: "Vestido"),
            AVista(5000m, paga: true, categoriaId: 1, categoria: "Buffet"),
            Parcelada(3000m, pagoEmParcelas: 1000m, categoriaId: 1, categoria: "Buffet"),
            AVista(2000m, paga: false, categoriaId: 3, categoria: "Música")
        };

        var r = ResumoFinanceiroCalculadora.Calcular(60000m, despesas);

        Assert.Equal(3, r.PorCategoria.Count);
        Assert.Equal(new GastoCategoria(1, "Buffet", 8000m), r.PorCategoria[0]);
        Assert.Equal(new GastoCategoria(3, "Música", 2000m), r.PorCategoria[1]);
        Assert.Equal(new GastoCategoria(2, "Vestido", 1000m), r.PorCategoria[2]);
        Assert.Equal(r.Comprometido, r.PorCategoria.Sum(c => c.Valor));
    }

    [Fact]
    public void PorCategoria_DesempataPeloNome()
    {
        var despesas = new[]
        {
            AVista(1000m, paga: false, categoriaId: 2, categoria: "Vestido"),
            AVista(1000m, paga: false, categoriaId: 1, categoria: "Buffet")
        };

        var r = ResumoFinanceiroCalculadora.Calcular(60000m, despesas);

        Assert.Equal(["Buffet", "Vestido"], r.PorCategoria.Select(c => c.Nome));
    }

    [Theory]
    [InlineData(1000, 33.3)]
    [InlineData(2000, 66.7)]
    public void Percentual_TemUmaCasaDecimal(int comprometido, double esperado)
    {
        var r = ResumoFinanceiroCalculadora.Calcular(3000m, [AVista(comprometido, paga: false)]);

        Assert.Equal((decimal)esperado, r.Percentual);
    }

    [Theory]
    [InlineData(89900, NivelAlerta.Normal)]    // 89,9%
    [InlineData(90000, NivelAlerta.Atencao)]   // 90,0%
    [InlineData(100000, NivelAlerta.Atencao)]  // 100,0%: ainda não passou do orçamento
    [InlineData(100001, NivelAlerta.Estourado)] // acima de 100%
    public void Alerta_RespeitaOsLimitesDe90ENoEstouro(int comprometidoEmCentavos, NivelAlerta esperado)
    {
        // Orçamento de R$ 1.000,00 = 100000 centavos
        var comprometido = comprometidoEmCentavos / 100m;

        var r = ResumoFinanceiroCalculadora.Calcular(1000m, [AVista(comprometido, paga: false)]);

        Assert.Equal(esperado, r.Alerta);
    }

    [Fact]
    public void OrcamentoEstourado_SaldoFicaNegativo()
    {
        var r = ResumoFinanceiroCalculadora.Calcular(10000m, [AVista(12000m, paga: false)]);

        Assert.Equal(-2000m, r.Saldo);
        Assert.Equal(120.0m, r.Percentual);
        Assert.Equal(NivelAlerta.Estourado, r.Alerta);
    }

    [Fact]
    public void OrcamentoZerado_SemDespesas_NaoDividePorZero()
    {
        var r = ResumoFinanceiroCalculadora.Calcular(0m, []);

        Assert.Equal(0m, r.Percentual);
        Assert.Equal(NivelAlerta.Normal, r.Alerta);
    }

    [Fact]
    public void OrcamentoZerado_ComDespesa_EhEstourado()
    {
        var r = ResumoFinanceiroCalculadora.Calcular(0m, [AVista(100m, paga: false)]);

        Assert.Equal(0m, r.Percentual);
        Assert.Equal(-100m, r.Saldo);
        Assert.Equal(NivelAlerta.Estourado, r.Alerta);
    }
}