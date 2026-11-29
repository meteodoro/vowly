using Microsoft.EntityFrameworkCore;
using Vowly.Api.Data;
using Vowly.Api.Models;

namespace Vowly.Api.Repositories.Fornecedores;

public interface IFornecedorRepository
{
    Task<bool> ExistePorCasamentoAsync(int casamentoId, int id);
    Task<List<Fornecedor>> ListarPorCasamentoAsync(int casamentoId);
    Task<Fornecedor?> ObterPorCasamentoAsync(int casamentoId, int id);
    void Adicionar(Fornecedor fornecedor);
    void Remover(Fornecedor fornecedor);
}

public class FornecedorRepository(AppDbContext context) : IFornecedorRepository
{
    public Task<bool> ExistePorCasamentoAsync(int casamentoId, int id) =>
        context.Fornecedores.AnyAsync(f => f.Id == id && f.CasamentoId == casamentoId);

    public Task<List<Fornecedor>> ListarPorCasamentoAsync(int casamentoId) =>
        context.Fornecedores
            .AsNoTracking()
            .Where(f => f.CasamentoId == casamentoId)
            .OrderBy(f => f.Nome)
            .ToListAsync();

    // Com rastreamento (o service altera a entidade). Filtra pelo casamento: nunca devolve de outro usuário.
    public Task<Fornecedor?> ObterPorCasamentoAsync(int casamentoId, int id) =>
        context.Fornecedores.FirstOrDefaultAsync(f => f.Id == id && f.CasamentoId == casamentoId);

    public void Adicionar(Fornecedor fornecedor) => context.Fornecedores.Add(fornecedor);

    public void Remover(Fornecedor fornecedor) => context.Fornecedores.Remove(fornecedor);
}