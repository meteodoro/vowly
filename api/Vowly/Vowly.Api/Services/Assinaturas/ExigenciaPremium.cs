using Vowly.Api.Enums;
using Vowly.Api.Repositories.Assinaturas;
using Vowly.Api.Services.Comum;

namespace Vowly.Api.Services.Assinaturas;

public interface IExigenciaPremium
{
    /// Ok se o Premium está vigente; senão, Falha com TipoErro.Proibido (403).
    Task<Resultado<bool>> ExigirAsync(string usuarioId, string recurso);
}

public class ExigenciaPremium(IAssinaturaRepository assinaturaRepository) : IExigenciaPremium
{
    public async Task<Resultado<bool>> ExigirAsync(string usuarioId, string recurso)
    {
        var assinatura = await assinaturaRepository.ObterPorUsuarioAsync(usuarioId, somenteLeitura: true);

        return PlanoRegras.PremiumAtivo(assinatura, DateTime.UtcNow)
            ? Resultado<bool>.Ok(true)
            : Resultado<bool>.Falha(TipoErro.Proibido, $"{recurso} é um recurso do plano Premium.");
    }
}