using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using Vowly.Api.Enums;
using Vowly.Api.Models;

namespace Vowly.Api.Data;

public class AppDbContext : IdentityDbContext<Usuario>
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
    {
    }
    
    public DbSet<Casamento> Casamentos { get; set; }
    public DbSet<Categoria> Categorias { get; set; }
    public DbSet<Compromisso> Compromissos { get; set; }
    public DbSet<Despesa> Despesas { get; set; }
    public DbSet<Fornecedor> Fornecedores { get; set; }
    public DbSet<Parcela> Parcelas { get; set; }
    public DbSet<Tarefa> Tarefas { get; set; }
    public DbSet<Assinatura> Assinaturas { get; set; }
    public DbSet<Cobranca> Cobrancas { get; set; }
    public DbSet<DocumentoFornecedor> DocumentosFornecedor => Set<DocumentoFornecedor>();
    public DbSet<Convidado> Convidados => Set<Convidado>();

    
    
    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);
        
        modelBuilder.Entity<Usuario>()
            .HasOne(u => u.Casamento)
            .WithOne(c => c.Usuario)
            .HasForeignKey<Casamento>(c => c.UsuarioId)
            .OnDelete(DeleteBehavior.Cascade);
        
        modelBuilder.Entity<Casamento>()
            .Property(c => c.OrcamentoTotal)
            .HasPrecision(18, 2);
        
        modelBuilder.Entity<Usuario>()
            .HasOne(u => u.Assinatura)
            .WithOne(a => a.Usuario)
            .HasForeignKey<Assinatura>(a => a.UsuarioId)
            .OnDelete(DeleteBehavior.Cascade);
        
        modelBuilder.Entity<Usuario>(u =>
        {
            u.Property(x => x.AvisarParcelas).HasDefaultValue(true);
            u.Property(x => x.AvisarCompromissos).HasDefaultValue(true);
            u.Property(x => x.AvisarTarefas).HasDefaultValue(true);
        });
        
        modelBuilder.Entity<Assinatura>()
            .Property(a => a.ValorMensal)
            .HasPrecision(18, 2);
        
        modelBuilder.Entity<Despesa>()
            .HasMany(d => d.Parcelas)
            .WithOne(p => p.Despesa)
            .HasForeignKey(p => p.DespesaId)
            .OnDelete(DeleteBehavior.Cascade);
        
        modelBuilder.Entity<Despesa>()
            .Property(d => d.ValorTotal)
            .HasPrecision(18, 2);

        modelBuilder.Entity<Categoria>()
            .HasMany(c => c.Despesas)
            .WithOne(d => d.Categoria)
            .HasForeignKey(d => d.CategoriaId)
            .OnDelete(DeleteBehavior.Restrict);
        
        modelBuilder.Entity<Parcela>()
            .Property(p => p.Valor)
            .HasPrecision(18, 2);
        
        modelBuilder.Entity<Fornecedor>()
            .HasMany(f => f.Despesas)
            .WithOne(d => d.Fornecedor)
            .HasForeignKey(d => d.FornecedorId)
            .OnDelete(DeleteBehavior.SetNull);
        
        modelBuilder.Entity<Fornecedor>(e =>
        {
            e.Property(f => f.Status).HasConversion<string>().HasMaxLength(20).HasDefaultValue(StatusFornecedor.Cotando);
            e.Property(f => f.ValorOrcado).HasPrecision(18, 2);
            e.Property(f => f.Nome).HasMaxLength(100);
            e.Property(f => f.Servico).HasMaxLength(60);
        });
        
        modelBuilder.Entity<DocumentoFornecedor>(e =>
        {
            e.Property(d => d.Nome).HasMaxLength(150);
            e.Property(d => d.TipoMime).HasMaxLength(50);
            e.Property(d => d.Tipo).HasConversion<string>().HasMaxLength(20);
            e.Property(d => d.Conteudo).HasColumnType("bytea");
            e.HasIndex(d => d.FornecedorId);
            // Excluir o fornecedor (ou o casamento, ou a conta) apaga os documentos em cascata
            e.HasOne(d => d.Fornecedor)
                .WithMany(f => f.Documentos)
                .HasForeignKey(d => d.FornecedorId)
                .OnDelete(DeleteBehavior.Cascade);
        });
        
        modelBuilder.Entity<Tarefa>(e =>
        {
            e.Property(t => t.Titulo).HasMaxLength(120);
            e.Property(t => t.Etapa).HasMaxLength(40);
            e.Property(t => t.Responsavel).HasMaxLength(60);
            e.HasIndex(t => t.CasamentoId);
        });
        
        modelBuilder.Entity<Cobranca>()
            .Property(c => c.Valor)
            .HasPrecision(18, 2);
    }

}