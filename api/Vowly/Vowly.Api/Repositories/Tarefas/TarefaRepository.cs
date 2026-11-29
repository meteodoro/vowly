using Microsoft.EntityFrameworkCore;
using Vowly.Api.Data;
using Vowly.Api.Models;

namespace Vowly.Api.Repositories.Tarefas;

public interface ITarefaRepository
{
    Task<List<Tarefa>> ListarPorCasamentoAsync(int casamentoId);
    Task<Tarefa?> ObterPorCasamentoAsync(int casamentoId, int id);
    void Adicionar(Tarefa tarefa);
    void AdicionarVarias(IEnumerable<Tarefa> tarefas);
    void Remover(Tarefa tarefa);
}

public class TarefaRepository(AppDbContext context) : ITarefaRepository
{
    public Task<List<Tarefa>> ListarPorCasamentoAsync(int casamentoId) =>
        context.Tarefas
            .AsNoTracking()
            .Where(t => t.CasamentoId == casamentoId)
            .OrderBy(t => t.Id)
            .ToListAsync();

    // Com rastreamento: o service altera a entidade. Sempre filtrado pelo casamento.
    public Task<Tarefa?> ObterPorCasamentoAsync(int casamentoId, int id) =>
        context.Tarefas.FirstOrDefaultAsync(t => t.Id == id && t.CasamentoId == casamentoId);

    public void Adicionar(Tarefa tarefa) => context.Tarefas.Add(tarefa);
    public void AdicionarVarias(IEnumerable<Tarefa> tarefas) => context.Tarefas.AddRange(tarefas);
    public void Remover(Tarefa tarefa) => context.Tarefas.Remove(tarefa);
}