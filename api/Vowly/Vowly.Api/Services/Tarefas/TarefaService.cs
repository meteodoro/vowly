using Vowly.Api.Dtos.Tarefas;
using Vowly.Api.Enums;
using Vowly.Api.Models;
using Vowly.Api.Repositories.Casamentos;
using Vowly.Api.Repositories.Comum;
using Vowly.Api.Repositories.Tarefas;
using Vowly.Api.Services.Assinaturas;
using Vowly.Api.Services.Comum;

namespace Vowly.Api.Services.Tarefas;

public interface ITarefaService
{
    Task<Resultado<List<TarefaResponse>>> ListarAsync(string usuarioId);
    Task<Resultado<TarefaResponse>> CriarAsync(string usuarioId, SalvarTarefaRequest request);
    Task<Resultado<TarefaResponse>> AtualizarAsync(string usuarioId, int id, SalvarTarefaRequest request);
    Task<Resultado<TarefaResponse>> DefinirConclusaoAsync(string usuarioId, int id, bool concluida);
    Task<Resultado<bool>> ExcluirAsync(string usuarioId, int id);
    Task<Resultado<List<TarefaResponse>>> CriarLoteAsync(string usuarioId, CriarTarefasLoteRequest request);
}

public class TarefaService(
    ICasamentoRepository casamentoRepository,
    ITarefaRepository tarefaRepository,
    IExigenciaPremium exigenciaPremium,
    IUnitOfWork unitOfWork) : ITarefaService
{
    private const string Recurso = "O checklist de tarefas";
    private const string SemCasamento = "Cadastre o casamento antes de usar as tarefas.";
    private const string NaoEncontrada = "Tarefa não encontrada.";

    public async Task<Resultado<List<TarefaResponse>>> ListarAsync(string usuarioId)
    {
        var (casamentoId, erro, mensagem) = await PrepararAsync(usuarioId);
        if (casamentoId is null) return Resultado<List<TarefaResponse>>.Falha(erro!.Value, mensagem!);

        var lista = await tarefaRepository.ListarPorCasamentoAsync(casamentoId.Value);
        return Resultado<List<TarefaResponse>>.Ok(lista.Select(Mapear).ToList());
    }

    public async Task<Resultado<TarefaResponse>> CriarAsync(string usuarioId, SalvarTarefaRequest request)
    {
        var (casamentoId, erro, mensagem) = await PrepararAsync(usuarioId);
        if (casamentoId is null) return Resultado<TarefaResponse>.Falha(erro!.Value, mensagem!);

        var tarefa = new Tarefa { CasamentoId = casamentoId.Value };
        var invalido = Aplicar(tarefa, request);
        if (invalido is not null) return Resultado<TarefaResponse>.Falha(TipoErro.Invalido, invalido);

        tarefaRepository.Adicionar(tarefa);
        await unitOfWork.SalvarAsync();
        return Resultado<TarefaResponse>.Ok(Mapear(tarefa));
    }

    public async Task<Resultado<TarefaResponse>> AtualizarAsync(string usuarioId, int id, SalvarTarefaRequest request)
    {
        var (casamentoId, erro, mensagem) = await PrepararAsync(usuarioId);
        if (casamentoId is null) return Resultado<TarefaResponse>.Falha(erro!.Value, mensagem!);

        var tarefa = await tarefaRepository.ObterPorCasamentoAsync(casamentoId.Value, id);
        if (tarefa is null) return Resultado<TarefaResponse>.Falha(TipoErro.NaoEncontrado, NaoEncontrada);

        var invalido = Aplicar(tarefa, request);
        if (invalido is not null) return Resultado<TarefaResponse>.Falha(TipoErro.Invalido, invalido);

        await unitOfWork.SalvarAsync();
        return Resultado<TarefaResponse>.Ok(Mapear(tarefa));
    }

    public async Task<Resultado<TarefaResponse>> DefinirConclusaoAsync(string usuarioId, int id, bool concluida)
    {
        var (casamentoId, erro, mensagem) = await PrepararAsync(usuarioId);
        if (casamentoId is null) return Resultado<TarefaResponse>.Falha(erro!.Value, mensagem!);

        var tarefa = await tarefaRepository.ObterPorCasamentoAsync(casamentoId.Value, id);
        if (tarefa is null) return Resultado<TarefaResponse>.Falha(TipoErro.NaoEncontrado, NaoEncontrada);

        tarefa.Concluida = concluida;
        await unitOfWork.SalvarAsync();
        return Resultado<TarefaResponse>.Ok(Mapear(tarefa));
    }

    public async Task<Resultado<bool>> ExcluirAsync(string usuarioId, int id)
    {
        var (casamentoId, erro, mensagem) = await PrepararAsync(usuarioId);
        if (casamentoId is null) return Resultado<bool>.Falha(erro!.Value, mensagem!);

        var tarefa = await tarefaRepository.ObterPorCasamentoAsync(casamentoId.Value, id);
        if (tarefa is null) return Resultado<bool>.Falha(TipoErro.NaoEncontrado, NaoEncontrada);

        tarefaRepository.Remover(tarefa);
        await unitOfWork.SalvarAsync();
        return Resultado<bool>.Ok(true);
    }

    /// Cria várias tarefas de uma vez (checklist pronto), numa transação só.
    /// Ignora as que já existem na mesma etapa com o mesmo título (sem diferenciar maiúsculas).
    public async Task<Resultado<List<TarefaResponse>>> CriarLoteAsync(string usuarioId, CriarTarefasLoteRequest request)
    {
        var (casamentoId, erro, mensagem) = await PrepararAsync(usuarioId);
        if (casamentoId is null) return Resultado<List<TarefaResponse>>.Falha(erro!.Value, mensagem!);

        var existentes = await tarefaRepository.ListarPorCasamentoAsync(casamentoId.Value);
        var chaves = existentes.Select(t => Chave(t.Etapa, t.Titulo)).ToHashSet();

        var novas = new List<Tarefa>();
        foreach (var item in request.Tarefas)
        {
            var titulo = item.Titulo.Trim();
            if (titulo.Length == 0)
                return Resultado<List<TarefaResponse>>.Falha(TipoErro.Invalido, "Informe o título de todas as tarefas.");

            var etapa = Texto(item.Etapa);
            if (!chaves.Add(Chave(etapa, titulo))) continue; // já existe (ou repetida no próprio lote)

            novas.Add(new Tarefa
            {
                CasamentoId = casamentoId.Value,
                Titulo = titulo,
                Prazo = item.Prazo,
                Etapa = etapa
            });
        }

        if (novas.Count > 0)
        {
            tarefaRepository.AdicionarVarias(novas);
            await unitOfWork.SalvarAsync();
        }

        return Resultado<List<TarefaResponse>>.Ok(novas.Select(Mapear).ToList());
    }

    private async Task<(int? CasamentoId, TipoErro? Erro, string? Mensagem)> PrepararAsync(string usuarioId)
    {
        var premium = await exigenciaPremium.ExigirAsync(usuarioId, Recurso);
        if (!premium.Sucesso) return (null, premium.Erro, premium.Mensagem);

        var casamentoId = await casamentoRepository.ObterIdPorUsuarioAsync(usuarioId);
        return casamentoId is null
            ? (null, TipoErro.NaoEncontrado, SemCasamento)
            : (casamentoId, null, null);
    }

    private static string? Aplicar(Tarefa tarefa, SalvarTarefaRequest r)
    {
        var titulo = r.Titulo.Trim();
        if (titulo.Length == 0) return "Informe o título da tarefa.";

        tarefa.Titulo = titulo;
        tarefa.Prazo = r.Prazo;
        tarefa.Responsavel = Texto(r.Responsavel);
        tarefa.Etapa = Texto(r.Etapa);
        return null;
    }

    private static string? Texto(string? valor) => string.IsNullOrWhiteSpace(valor) ? null : valor.Trim();

    private static string Chave(string? etapa, string titulo) => $"{etapa}|{titulo.Trim().ToLowerInvariant()}";

    private static TarefaResponse Mapear(Tarefa t) => new()
    {
        Id = t.Id,
        Titulo = t.Titulo,
        Prazo = t.Prazo,
        Responsavel = t.Responsavel,
        Concluida = t.Concluida,
        Etapa = t.Etapa
    };
}
