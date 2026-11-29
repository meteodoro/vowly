using System.ComponentModel;
using ModelContextProtocol.Server;
using Vowly.Mcp.Api;

namespace Vowly.Mcp.Tools;

// Todas as ferramentas são somente leitura: a IA consulta, mas não altera nada
[McpServerToolType]
public static class VowlyTools
{
    [McpServerTool(Name = "resumo_orcamento", ReadOnly = true),
     Description("Resumo financeiro do casamento: orçamento total, valor comprometido, pago, a pagar, " +
                 "saldo, percentual do orçamento comprometido, alerta de estouro e gasto por categoria.")]
    public static Task<string> ResumoOrcamento(VowlyApiClient api, CancellationToken cancelamento) =>
        api.ObterAsync("api/dashboard/resumo", cancelamento);

    [McpServerTool(Name = "listar_categorias", ReadOnly = true),
     Description("Lista as categorias de despesa do casamento (buffet, vestido, decoração etc.) com seus ids. " +
                 "Use para descobrir o categoriaId antes de filtrar despesas.")]
    public static Task<string> ListarCategorias(VowlyApiClient api, CancellationToken cancelamento) =>
        api.ObterAsync("api/categorias", cancelamento);

    [McpServerTool(Name = "listar_despesas", ReadOnly = true),
     Description("Lista as despesas do casamento, com valor, categoria, status e próximo vencimento. " +
                 "Os filtros são opcionais.")]
    public static Task<string> ListarDespesas(
        VowlyApiClient api,
        CancellationToken cancelamento,
        [Description("Id da categoria (veja listar_categorias).")] int? categoriaId = null,
        [Description("Status da despesa: APagar, EmPagamento ou Paga.")] string? status = null) =>
        api.ObterAsync(VowlyApiClient.Rota("api/despesas",
            ("categoriaId", categoriaId), ("status", status)), cancelamento);

    [McpServerTool(Name = "parcelas_pendentes", ReadOnly = true),
     Description("Parcelas atrasadas e parcelas que vencem nos próximos dias, com os totais de cada grupo.")]
    public static Task<string> ParcelasPendentes(
        VowlyApiClient api,
        CancellationToken cancelamento,
        [Description("Janela em dias a partir de hoje, de 1 a 365. Padrão: 30.")] int dias = 30) =>
        api.ObterAsync(VowlyApiClient.Rota("api/parcelas/pendentes", ("dias", dias)), cancelamento);

    [McpServerTool(Name = "listar_parcelas", ReadOnly = true),
     Description("Lista parcelas (pagas e em aberto) com vencimento e data de pagamento. " +
                 "Informe mês e ano juntos para ver só um mês; sem eles, devolve todas.")]
    public static Task<string> ListarParcelas(
        VowlyApiClient api,
        CancellationToken cancelamento,
        [Description("Mês de 1 a 12. Deve vir junto com o ano.")] int? mes = null,
        [Description("Ano com quatro dígitos, por exemplo 2027. Deve vir junto com o mês.")] int? ano = null) =>
        api.ObterAsync(VowlyApiClient.Rota("api/parcelas", ("mes", mes), ("ano", ano)), cancelamento);

    [McpServerTool(Name = "listar_compromissos", ReadOnly = true),
     Description("Lista os compromissos da agenda do casamento (provas, degustações, reuniões), " +
                 "com data, local e status.")]
    public static Task<string> ListarCompromissos(
        VowlyApiClient api,
        CancellationToken cancelamento,
        [Description("Filtro opcional de status: Pendente ou Concluido.")] string? status = null) =>
        api.ObterAsync(VowlyApiClient.Rota("api/compromissos", ("status", status)), cancelamento);

    [McpServerTool(Name = "lembretes_agenda", ReadOnly = true),
     Description("Compromissos atrasados e compromissos pendentes próximos, conforme a antecedência " +
                 "de lembrete de cada um.")]
    public static Task<string> LembretesAgenda(VowlyApiClient api, CancellationToken cancelamento) =>
        api.ObterAsync("api/compromissos/lembretes", cancelamento);

    [McpServerTool(Name = "situacao_plano", ReadOnly = true),
     Description("Plano do casal (Gratuito ou Premium), vigência da assinatura, quantas despesas já " +
                 "foram cadastradas e qual é o limite.")]
    public static Task<string> SituacaoPlano(VowlyApiClient api, CancellationToken cancelamento) =>
        api.ObterAsync("api/assinatura", cancelamento);
}