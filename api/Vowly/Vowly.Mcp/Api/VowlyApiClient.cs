using System.Globalization;

namespace Vowly.Mcp.Api;

public class VowlyApiClient(HttpClient http, IHttpContextAccessor contexto)
{
    // Faz um GET na API com o mesmo token que o cliente MCP enviou.
    // Devolve o JSON da API ou uma mensagem de erro em texto (o Claude consegue ler e explicar).
    public async Task<string> ObterAsync(string rota, CancellationToken cancelamento)
    {
        var autorizacao = contexto.HttpContext?.Request.Headers.Authorization.ToString();

        if (string.IsNullOrWhiteSpace(autorizacao))
            return "Erro: token ausente. Configure o cabeçalho Authorization (Bearer <token>) no cliente MCP.";

        using var requisicao = new HttpRequestMessage(HttpMethod.Get, rota);
        requisicao.Headers.TryAddWithoutValidation("Authorization", autorizacao);

        try
        {
            using var resposta = await http.SendAsync(requisicao, cancelamento);
            var corpo = await resposta.Content.ReadAsStringAsync(cancelamento);

            return resposta.IsSuccessStatusCode
                ? corpo
                : $"Erro {(int)resposta.StatusCode}: {corpo}";
        }
        catch (HttpRequestException)
        {
            return "Erro: não foi possível falar com a API do Vowly. Verifique se ela está em execução.";
        }
    }

    // Monta "caminho?a=1&b=2" ignorando os parâmetros nulos
    public static string Rota(string caminho, params (string Nome, object? Valor)[] parametros)
    {
        var partes = parametros
            .Where(p => p.Valor is not null)
            .Select(p => $"{p.Nome}={Uri.EscapeDataString(Convert.ToString(p.Valor, CultureInfo.InvariantCulture)!)}");

        var consulta = string.Join("&", partes);

        return consulta.Length == 0 ? caminho : $"{caminho}?{consulta}";
    }
}