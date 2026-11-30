using Vowly.Api.Dtos.Convidados;
using Vowly.Api.Enums;
using Vowly.Api.Models;
using Vowly.Api.Repositories.Casamentos;
using Vowly.Api.Repositories.Comum;
using Vowly.Api.Repositories.Convidados;
using Vowly.Api.Services.Comum;

namespace Vowly.Api.Services.Convidados;

public interface IConvidadoService
{
    Task<Resultado<List<ConvidadoResponse>>> ListarAsync(string usuarioId);
    Task<Resultado<ConvidadoResponse>> CriarAsync(string usuarioId, SalvarConvidadoRequest request);
    Task<Resultado<ConvidadoResponse>> AtualizarAsync(string usuarioId, int id, SalvarConvidadoRequest request);
    Task<Resultado<ConvidadoResponse>> DefinirStatusAsync(string usuarioId, int id, StatusConvite status);
    Task<Resultado<bool>> ExcluirAsync(string usuarioId, int id);
}

public class ConvidadoService(
    ICasamentoRepository casamentoRepository,
    IConvidadoRepository convidadoRepository,
    IUnitOfWork unitOfWork) : IConvidadoService
{
    private const string SemCasamento = "Cadastre o casamento antes de usar a lista de convidados.";
    private const string NaoEncontrado = "Convidado não encontrado.";

    public async Task<Resultado<List<ConvidadoResponse>>> ListarAsync(string usuarioId)
    {
        var casamentoId = await casamentoRepository.ObterIdPorUsuarioAsync(usuarioId);
        if (casamentoId is null)
            return Resultado<List<ConvidadoResponse>>.Falha(TipoErro.NaoEncontrado, SemCasamento);

        var lista = await convidadoRepository.ListarPorCasamentoAsync(casamentoId.Value);
        return Resultado<List<ConvidadoResponse>>.Ok(lista.Select(Mapear).ToList());
    }

    public async Task<Resultado<ConvidadoResponse>> CriarAsync(string usuarioId, SalvarConvidadoRequest request)
    {
        var casamentoId = await casamentoRepository.ObterIdPorUsuarioAsync(usuarioId);
        if (casamentoId is null)
            return Resultado<ConvidadoResponse>.Falha(TipoErro.NaoEncontrado, SemCasamento);

        var convidado = new Convidado { CasamentoId = casamentoId.Value };
        var invalido = Aplicar(convidado, request);
        if (invalido is not null)
            return Resultado<ConvidadoResponse>.Falha(TipoErro.Invalido, invalido);

        convidadoRepository.Adicionar(convidado);
        await unitOfWork.SalvarAsync();
        return Resultado<ConvidadoResponse>.Ok(Mapear(convidado));
    }

    public async Task<Resultado<ConvidadoResponse>> AtualizarAsync(
        string usuarioId, int id, SalvarConvidadoRequest request)
    {
        var casamentoId = await casamentoRepository.ObterIdPorUsuarioAsync(usuarioId);
        if (casamentoId is null)
            return Resultado<ConvidadoResponse>.Falha(TipoErro.NaoEncontrado, SemCasamento);

        var convidado = await convidadoRepository.ObterPorCasamentoAsync(casamentoId.Value, id);
        if (convidado is null)
            return Resultado<ConvidadoResponse>.Falha(TipoErro.NaoEncontrado, NaoEncontrado);

        var invalido = Aplicar(convidado, request);
        if (invalido is not null)
            return Resultado<ConvidadoResponse>.Falha(TipoErro.Invalido, invalido);

        await unitOfWork.SalvarAsync();
        return Resultado<ConvidadoResponse>.Ok(Mapear(convidado));
    }

    public async Task<Resultado<ConvidadoResponse>> DefinirStatusAsync(
        string usuarioId, int id, StatusConvite status)
    {
        var casamentoId = await casamentoRepository.ObterIdPorUsuarioAsync(usuarioId);
        if (casamentoId is null)
            return Resultado<ConvidadoResponse>.Falha(TipoErro.NaoEncontrado, SemCasamento);

        var convidado = await convidadoRepository.ObterPorCasamentoAsync(casamentoId.Value, id);
        if (convidado is null)
            return Resultado<ConvidadoResponse>.Falha(TipoErro.NaoEncontrado, NaoEncontrado);

        convidado.Status = status;
        await unitOfWork.SalvarAsync();
        return Resultado<ConvidadoResponse>.Ok(Mapear(convidado));
    }

    public async Task<Resultado<bool>> ExcluirAsync(string usuarioId, int id)
    {
        var casamentoId = await casamentoRepository.ObterIdPorUsuarioAsync(usuarioId);
        if (casamentoId is null)
            return Resultado<bool>.Falha(TipoErro.NaoEncontrado, SemCasamento);

        var convidado = await convidadoRepository.ObterPorCasamentoAsync(casamentoId.Value, id);
        if (convidado is null)
            return Resultado<bool>.Falha(TipoErro.NaoEncontrado, NaoEncontrado);

        convidadoRepository.Remover(convidado);
        await unitOfWork.SalvarAsync();
        return Resultado<bool>.Ok(true);
    }

    private static string? Aplicar(Convidado convidado, SalvarConvidadoRequest r)
    {
        var nome = r.Nome.Trim();
        if (nome.Length == 0) return "Informe o nome do convidado.";

        convidado.Nome = nome;
        convidado.Grupo = r.Grupo;
        convidado.Acompanhantes = r.Acompanhantes;
        convidado.Status = r.Status;
        return null;
    }

    private static ConvidadoResponse Mapear(Convidado c) => new()
    {
        Id = c.Id,
        Nome = c.Nome,
        Grupo = c.Grupo,
        Acompanhantes = c.Acompanhantes,
        Status = c.Status
    };
}