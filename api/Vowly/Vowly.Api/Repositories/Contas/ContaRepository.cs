using Microsoft.EntityFrameworkCore;
using Vowly.Api.Data;
using Vowly.Api.Models;

namespace Vowly.Api.Repositories.Contas;

public interface IContaRepository
{ 
    Task ExcluirContaAsync(Usuario usuario);
}

public class ContaRepository(AppDbContext context) : IContaRepository
{
    public async Task ExcluirContaAsync(Usuario usuario)
    {
        await using var transacao = await context.Database.BeginTransactionAsync();

        // Categoria -> Despesa é Restrict (o banco recusa apagar a categoria com despesas), então as despesas
        // saem primeiro. As parcelas saem junto (cascade no banco).
        await context.Despesas
            .Where(d => d.Casamento.UsuarioId == usuario.Id)
            .ExecuteDeleteAsync();

        // O resto (casamento, categorias, compromissos, fornecedores, tarefas, assinatura, cobranças e papéis
        // do Identity) sai em cascata a partir do usuário.
        context.Remove(usuario);
        await context.SaveChangesAsync();

        await transacao.CommitAsync();
    }
}