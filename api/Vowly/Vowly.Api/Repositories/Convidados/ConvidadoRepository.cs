using Microsoft.EntityFrameworkCore;
using Vowly.Api.Data;
using Vowly.Api.Models;

namespace Vowly.Api.Repositories.Convidados;

public interface IConvidadoRepository
{
    Task<List<Convidado>> ListarPorCasamentoAsync(int casamentoId);
    Task<Convidado?> ObterPorCasamentoAsync(int casamentoId, int id);
    void Adicionar(Convidado convidado);
    void Remover(Convidado convidado);
}

public class ConvidadoRepository(AppDbContext context) : IConvidadoRepository
{
    public Task<List<Convidado>> ListarPorCasamentoAsync(int casamentoId) =>
        context.Convidados
            .AsNoTracking()
            .Where(c => c.CasamentoId == casamentoId)
            .OrderBy(c => c.Nome)
            .ToListAsync();

    // Com rastreamento: o service altera a entidade. Sempre filtrado pelo casamento.
    public Task<Convidado?> ObterPorCasamentoAsync(int casamentoId, int id) =>
        context.Convidados.FirstOrDefaultAsync(c => c.Id == id && c.CasamentoId == casamentoId);

    public void Adicionar(Convidado convidado) => context.Convidados.Add(convidado);
    public void Remover(Convidado convidado) => context.Convidados.Remove(convidado);
}