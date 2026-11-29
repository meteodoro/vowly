using Microsoft.EntityFrameworkCore;
using Vowly.Api.Data;
using Vowly.Api.Enums;
using Vowly.Api.Models;

namespace Vowly.Api.Repositories.Documentos;

public record DocumentoResumo(int Id, int FornecedorId, string Nome, TipoDocumento Tipo, long Tamanho, DateTime CriadoEm);

public record ArquivoArmazenado(string Nome, string TipoMime, byte[] Conteudo);

public interface IDocumentoFornecedorRepository
{
    Task<List<DocumentoResumo>> ListarPorFornecedorAsync(int fornecedorId);
    Task<int> ContarPorFornecedorAsync(int fornecedorId);
    Task<ArquivoArmazenado?> ObterArquivoAsync(int casamentoId, int id);
    Task<bool> ExcluirAsync(int casamentoId, int id);
    void Adicionar(DocumentoFornecedor documento);
}

public class DocumentoFornecedorRepository(AppDbContext context) : IDocumentoFornecedorRepository
{
    // Projeção: o conteúdo (bytea) fica de fora da listagem
    public Task<List<DocumentoResumo>> ListarPorFornecedorAsync(int fornecedorId) =>
        context.DocumentosFornecedor
            .AsNoTracking()
            .Where(d => d.FornecedorId == fornecedorId)
            .OrderByDescending(d => d.CriadoEm)
            .Select(d => new DocumentoResumo(d.Id, d.FornecedorId, d.Nome, d.Tipo, d.Tamanho, d.CriadoEm))
            .ToListAsync();

    public Task<int> ContarPorFornecedorAsync(int fornecedorId) =>
        context.DocumentosFornecedor.CountAsync(d => d.FornecedorId == fornecedorId);

    // Só devolve se o documento pertencer a um fornecedor do casamento
    public Task<ArquivoArmazenado?> ObterArquivoAsync(int casamentoId, int id) =>
        context.DocumentosFornecedor
            .AsNoTracking()
            .Where(d => d.Id == id && d.Fornecedor.CasamentoId == casamentoId)
            .Select(d => new ArquivoArmazenado(d.Nome, d.TipoMime, d.Conteudo))
            .FirstOrDefaultAsync();

    // Apaga direto no banco, sem carregar o conteúdo na memória
    public async Task<bool> ExcluirAsync(int casamentoId, int id) =>
        await context.DocumentosFornecedor
            .Where(d => d.Id == id && d.Fornecedor.CasamentoId == casamentoId)
            .ExecuteDeleteAsync() > 0;

    public void Adicionar(DocumentoFornecedor documento) => context.DocumentosFornecedor.Add(documento);
}
