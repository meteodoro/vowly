using Microsoft.AspNetCore.Identity;
using Vowly.Api.Dtos.Contas;
using Vowly.Api.Enums;
using Vowly.Api.Models;
using Vowly.Api.Repositories.Contas;
using Vowly.Api.Services.Comum;

namespace Vowly.Api.Services.Contas;

public interface IContaService
{
    Task<Resultado<PerfilResponse>> AtualizarNomeAsync(string usuarioId, AtualizarNomeRequest request);
    Task<Resultado<bool>> AlterarSenhaAsync(string usuarioId, AlterarSenhaRequest request);
    Task<Resultado<bool>> ExcluirContaAsync(string usuarioId, ExcluirContaRequest request);
    Task<Resultado<PreferenciasAvisosResponse>> ObterPreferenciasAsync(string usuarioId);
    Task<Resultado<PreferenciasAvisosResponse>> AtualizarPreferenciasAsync(
        string usuarioId, PreferenciasAvisosRequest request);
}

public class ContaService(UserManager<Usuario> userManager, IContaRepository contaRepository) : IContaService
{
    private const int NomeMinimo = 2;
    private const int NomeMaximo = 60;
    private const string SenhaIncorreta = "Senha atual incorreta.";
    private const string ContaNaoEncontrada = "Conta não encontrada.";

    public async Task<Resultado<PerfilResponse>> AtualizarNomeAsync(string usuarioId, AtualizarNomeRequest request)
    {
        var nome = request.Nome.Trim();
        if (nome.Length is < NomeMinimo or > NomeMaximo)
            return Resultado<PerfilResponse>.Falha(TipoErro.Invalido,
                $"O nome deve ter entre {NomeMinimo} e {NomeMaximo} caracteres.");

        var usuario = await userManager.FindByIdAsync(usuarioId);
        if (usuario is null)
            return Resultado<PerfilResponse>.Falha(TipoErro.NaoEncontrado, ContaNaoEncontrada);

        usuario.Nome = nome;
        var resultado = await userManager.UpdateAsync(usuario);

        return resultado.Succeeded
            ? Resultado<PerfilResponse>.Ok(new PerfilResponse { Nome = usuario.Nome })
            : Resultado<PerfilResponse>.Falha(TipoErro.ErroInterno, "Não foi possível salvar o nome. Tente novamente.");
    }

    public async Task<Resultado<bool>> AlterarSenhaAsync(string usuarioId, AlterarSenhaRequest request)
    {
        var usuario = await userManager.FindByIdAsync(usuarioId);
        if (usuario is null)
            return Resultado<bool>.Falha(TipoErro.NaoEncontrado, ContaNaoEncontrada);

        if (request.NovaSenha == request.SenhaAtual)
            return Resultado<bool>.Falha(TipoErro.Invalido, "A nova senha deve ser diferente da atual.");

        var resultado = await userManager.ChangePasswordAsync(usuario, request.SenhaAtual, request.NovaSenha);

        if (resultado.Succeeded)
            return Resultado<bool>.Ok(true);

        // 400 (e não 401) de propósito: um 401 faria o front encerrar a sessão
        if (resultado.Errors.Any(e => e.Code == "PasswordMismatch"))
            return Resultado<bool>.Falha(TipoErro.Invalido, SenhaIncorreta);

        return Resultado<bool>.Falha(TipoErro.Invalido, string.Join(" ", resultado.Errors.Select(e => e.Description)));
    }

    public async Task<Resultado<bool>> ExcluirContaAsync(string usuarioId, ExcluirContaRequest request)
    {
        var usuario = await userManager.FindByIdAsync(usuarioId);
        if (usuario is null)
            return Resultado<bool>.Falha(TipoErro.NaoEncontrado, ContaNaoEncontrada);

        if (!await userManager.CheckPasswordAsync(usuario, request.Senha))
            return Resultado<bool>.Falha(TipoErro.Invalido, "Senha incorreta.");

        await contaRepository.ExcluirContaAsync(usuario);

        return Resultado<bool>.Ok(true);
    }

    public async Task<Resultado<PreferenciasAvisosResponse>> ObterPreferenciasAsync(string usuarioId)
    {
        var usuario = await userManager.FindByIdAsync(usuarioId);

        return usuario is null
            ? Resultado<PreferenciasAvisosResponse>.Falha(TipoErro.NaoEncontrado, ContaNaoEncontrada)
            : Resultado<PreferenciasAvisosResponse>.Ok(MapearPreferencias(usuario));
    }

    public async Task<Resultado<PreferenciasAvisosResponse>> AtualizarPreferenciasAsync(
        string usuarioId, PreferenciasAvisosRequest request)
    {
        var usuario = await userManager.FindByIdAsync(usuarioId);
        if (usuario is null)
            return Resultado<PreferenciasAvisosResponse>.Falha(TipoErro.NaoEncontrado, ContaNaoEncontrada);

        usuario.AvisarParcelas = request.Parcelas;
        usuario.AvisarCompromissos = request.Compromissos;
        usuario.AvisarTarefas = request.Tarefas;

        var resultado = await userManager.UpdateAsync(usuario);

        return resultado.Succeeded
            ? Resultado<PreferenciasAvisosResponse>.Ok(MapearPreferencias(usuario))
            : Resultado<PreferenciasAvisosResponse>.Falha(TipoErro.ErroInterno,
                "Não foi possível salvar as preferências. Tente novamente.");
    }

    private static PreferenciasAvisosResponse MapearPreferencias(Usuario u) => new()
    {
        Parcelas = u.AvisarParcelas,
        Compromissos = u.AvisarCompromissos,
        Tarefas = u.AvisarTarefas
    };
}