using Vowly.Api.Dtos.Fornecedores;
using Vowly.Api.Enums;
using Vowly.Api.Models;
using Vowly.Api.Repositories.Casamentos;
using Vowly.Api.Repositories.Comum;
using Vowly.Api.Repositories.Fornecedores;
using Vowly.Api.Services.Assinaturas;
using Vowly.Api.Services.Comum;
using Vowly.Api.Services.Despesas;

namespace Vowly.Api.Services.Fornecedores;

public interface IFornecedorService
{
    Task<Resultado<List<FornecedorResponse>>> ListarAsync(string usuarioId);
    Task<Resultado<FornecedorResponse>> CriarAsync(string usuarioId, SalvarFornecedorRequest request);
    Task<Resultado<FornecedorResponse>> AtualizarAsync(string usuarioId, int id, SalvarFornecedorRequest request);
    Task<Resultado<bool>> ExcluirAsync(string usuarioId, int id);
    Task<Resultado<ContratacaoResponse>> ContratarAsync(string usuarioId, int id, ContratarFornecedorRequest request);
}

public class FornecedorService(
    ICasamentoRepository casamentoRepository,
    IFornecedorRepository fornecedorRepository,
    IDespesaService despesaService,
    IExigenciaPremium exigenciaPremium,
    IUnitOfWork unitOfWork) : IFornecedorService
{
    private const string Recurso = "Fornecedores";
    private const string SemCasamento = "Cadastre o casamento antes de usar os fornecedores.";
    private const string NaoEncontrado = "Fornecedor não encontrado.";
    private const int MaximoItens = 10;
    private const int MaximoTextoItem = 100;

    public async Task<Resultado<List<FornecedorResponse>>> ListarAsync(string usuarioId)
    {
        var (casamentoId, falha) = await PrepararAsync(usuarioId);
        if (casamentoId is null)
            return Resultado<List<FornecedorResponse>>.Falha(falha!.Value.Erro, falha.Value.Mensagem);

        var lista = await fornecedorRepository.ListarPorCasamentoAsync(casamentoId.Value);
        return Resultado<List<FornecedorResponse>>.Ok(lista.Select(Mapear).ToList());
    }

    public async Task<Resultado<FornecedorResponse>> CriarAsync(string usuarioId, SalvarFornecedorRequest request)
    {
        var (casamentoId, falha) = await PrepararAsync(usuarioId);
        if (casamentoId is null)
            return Resultado<FornecedorResponse>.Falha(falha!.Value.Erro, falha.Value.Mensagem);

        var fornecedor = new Fornecedor { CasamentoId = casamentoId.Value };
        var erro = Aplicar(fornecedor, request);
        if (erro is not null)
            return Resultado<FornecedorResponse>.Falha(TipoErro.Invalido, erro);

        fornecedorRepository.Adicionar(fornecedor);
        await unitOfWork.SalvarAsync();

        return Resultado<FornecedorResponse>.Ok(Mapear(fornecedor));
    }

    public async Task<Resultado<FornecedorResponse>> AtualizarAsync(
        string usuarioId, int id, SalvarFornecedorRequest request)
    {
        var (casamentoId, falha) = await PrepararAsync(usuarioId);
        if (casamentoId is null)
            return Resultado<FornecedorResponse>.Falha(falha!.Value.Erro, falha.Value.Mensagem);

        var fornecedor = await fornecedorRepository.ObterPorCasamentoAsync(casamentoId.Value, id);
        if (fornecedor is null)
            return Resultado<FornecedorResponse>.Falha(TipoErro.NaoEncontrado, NaoEncontrado);

        var erro = Aplicar(fornecedor, request);
        if (erro is not null)
            return Resultado<FornecedorResponse>.Falha(TipoErro.Invalido, erro);

        await unitOfWork.SalvarAsync();

        return Resultado<FornecedorResponse>.Ok(Mapear(fornecedor));
    }

    public async Task<Resultado<bool>> ExcluirAsync(string usuarioId, int id)
    {
        var (casamentoId, falha) = await PrepararAsync(usuarioId);
        if (casamentoId is null)
            return Resultado<bool>.Falha(falha!.Value.Erro, falha.Value.Mensagem);

        var fornecedor = await fornecedorRepository.ObterPorCasamentoAsync(casamentoId.Value, id);
        if (fornecedor is null)
            return Resultado<bool>.Falha(TipoErro.NaoEncontrado, NaoEncontrado);

        // As despesas ligadas continuam: o banco zera o FornecedorId delas (SetNull)
        fornecedorRepository.Remover(fornecedor);
        await unitOfWork.SalvarAsync();

        return Resultado<bool>.Ok(true);
    }

    public async Task<Resultado<ContratacaoResponse>> ContratarAsync(
        string usuarioId, int id, ContratarFornecedorRequest request)
    {
        var (casamentoId, falha) = await PrepararAsync(usuarioId);
        if (casamentoId is null)
            return Resultado<ContratacaoResponse>.Falha(falha!.Value.Erro, falha.Value.Mensagem);

        var escolhido = await fornecedorRepository.ObterPorCasamentoAsync(casamentoId.Value, id);
        if (escolhido is null)
            return Resultado<ContratacaoResponse>.Falha(TipoErro.NaoEncontrado, NaoEncontrado);

        if (escolhido.Status == StatusFornecedor.Contratado)
            return Resultado<ContratacaoResponse>.Falha(TipoErro.Conflito, "Este fornecedor já foi contratado.");

        Fornecedor? descartado = null;
        if (request.DescartadoId is not null)
        {
            if (request.DescartadoId == id)
                return Resultado<ContratacaoResponse>.Falha(TipoErro.Invalido,
                    "O fornecedor descartado deve ser outro.");

            descartado = await fornecedorRepository.ObterPorCasamentoAsync(casamentoId.Value, request.DescartadoId.Value);
            if (descartado is null)
                return Resultado<ContratacaoResponse>.Falha(TipoErro.NaoEncontrado, NaoEncontrado);

            if (descartado.Status == StatusFornecedor.Contratado)
                return Resultado<ContratacaoResponse>.Falha(TipoErro.Conflito,
                    "O outro fornecedor já foi contratado e não pode ser descartado.");

            if (!string.Equals(descartado.Servico.Trim(), escolhido.Servico.Trim(), StringComparison.OrdinalIgnoreCase))
                return Resultado<ContratacaoResponse>.Falha(TipoErro.Invalido,
                    "Só dá para comparar fornecedores da mesma categoria.");
        }

        // A despesa sempre nasce ligada ao fornecedor escolhido
        request.Despesa.FornecedorId = escolhido.Id;

        escolhido.Status = StatusFornecedor.Contratado;
        if (descartado is not null)
            descartado.Status = StatusFornecedor.Descartado;

        // Tudo ou nada: as mudanças de situação acima ficam só na memória (mesmo DbContext) e são
        // gravadas junto com a despesa e as parcelas, no SaveChanges de CriarAsync. Se a despesa
        // for recusada (validação), nada é gravado.
        var despesa = await despesaService.CriarAsync(usuarioId, request.Despesa);
        if (!despesa.Sucesso)
            return Resultado<ContratacaoResponse>.Falha(despesa.Erro!.Value, despesa.Mensagem!);

        return Resultado<ContratacaoResponse>.Ok(new ContratacaoResponse
        {
            Escolhido = Mapear(escolhido),
            Descartado = descartado is null ? null : Mapear(descartado),
            Despesa = despesa.Valor!
        });
    }

    // Premium + casamento. Devolve o id do casamento ou o motivo da falha.
    private async Task<(int? CasamentoId, (TipoErro Erro, string Mensagem)? Falha)> PrepararAsync(string usuarioId)
    {
        var premium = await exigenciaPremium.ExigirAsync(usuarioId, Recurso);
        if (!premium.Sucesso)
            return (null, (premium.Erro!.Value, premium.Mensagem!));

        var casamentoId = await casamentoRepository.ObterIdPorUsuarioAsync(usuarioId);
        return casamentoId is null
            ? (null, (TipoErro.NaoEncontrado, SemCasamento))
            : (casamentoId, null);
    }

    // Copia os campos do pedido para a entidade. Devolve a mensagem de erro, ou null se estiver tudo certo.
    private static string? Aplicar(Fornecedor fornecedor, SalvarFornecedorRequest r)
    {
        var nome = r.Nome.Trim();
        var servico = r.Servico.Trim();
        if (nome.Length == 0) return "Informe o nome do fornecedor.";
        if (servico.Length == 0) return "Informe a categoria do fornecedor.";

        var pros = LimparItens(r.Pros, out var erroPros);
        if (erroPros is not null) return $"Prós: {erroPros}";

        var contras = LimparItens(r.Contras, out var erroContras);
        if (erroContras is not null) return $"Contras: {erroContras}";

        fornecedor.Nome = nome;
        fornecedor.Servico = servico;
        fornecedor.Status = r.Status;
        fornecedor.Contato = Texto(r.Contato);
        fornecedor.Telefone = Texto(r.Telefone);
        fornecedor.Email = Texto(r.Email);
        fornecedor.Observacoes = Texto(r.Observacoes);
        fornecedor.ValorOrcado = r.ValorOrcado is null ? null : Math.Round(r.ValorOrcado.Value, 2);
        fornecedor.CondicoesPagamento = Texto(r.CondicoesPagamento);
        fornecedor.Pros = pros;
        fornecedor.Contras = contras;
        return null;
    }

    private static string? Texto(string? valor) =>
        string.IsNullOrWhiteSpace(valor) ? null : valor.Trim();

    private static List<string> LimparItens(List<string>? itens, out string? erro)
    {
        erro = null;
        var limpos = (itens ?? [])
            .Select(i => i?.Trim() ?? string.Empty)
            .Where(i => i.Length > 0)
            .ToList();

        if (limpos.Count > MaximoItens)
            erro = $"no máximo {MaximoItens} itens.";
        else if (limpos.Any(i => i.Length > MaximoTextoItem))
            erro = $"cada item pode ter até {MaximoTextoItem} caracteres.";

        return limpos;
    }

    private static FornecedorResponse Mapear(Fornecedor f) => new()
    {
        Id = f.Id,
        Nome = f.Nome,
        Servico = f.Servico,
        Status = f.Status,
        Contato = f.Contato,
        Telefone = f.Telefone,
        Email = f.Email,
        Observacoes = f.Observacoes,
        ValorOrcado = f.ValorOrcado,
        CondicoesPagamento = f.CondicoesPagamento,
        Pros = f.Pros,
        Contras = f.Contras
    };
}
