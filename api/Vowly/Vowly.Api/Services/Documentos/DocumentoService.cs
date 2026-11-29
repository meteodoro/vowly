using Vowly.Api.Dtos.Documentos;
using Vowly.Api.Enums;
using Vowly.Api.Models;
using Vowly.Api.Repositories.Casamentos;
using Vowly.Api.Repositories.Comum;
using Vowly.Api.Repositories.Documentos;
using Vowly.Api.Repositories.Fornecedores;
using Vowly.Api.Services.Assinaturas;
using Vowly.Api.Services.Comum;

namespace Vowly.Api.Services.Documentos;

public record ArquivoParaDownload(string Nome, string TipoMime, byte[] Conteudo);

public interface IDocumentoService
{
    Task<Resultado<List<DocumentoResponse>>> ListarAsync(string usuarioId, int fornecedorId);
    Task<Resultado<DocumentoResponse>> EnviarAsync(
        string usuarioId, int fornecedorId, string nomeOriginal, TipoDocumento tipo, byte[] conteudo);
    Task<Resultado<ArquivoParaDownload>> BaixarAsync(string usuarioId, int id);
    Task<Resultado<bool>> ExcluirAsync(string usuarioId, int id);
}

public class DocumentoService(
    ICasamentoRepository casamentoRepository,
    IFornecedorRepository fornecedorRepository,
    IDocumentoFornecedorRepository documentoRepository,
    IExigenciaPremium exigenciaPremium,
    IUnitOfWork unitOfWork) : IDocumentoService
{
    public const int TamanhoMaximoBytes = 10 * 1024 * 1024;
    public const int MaximoPorFornecedor = 10;

    private const string Recurso = "Documentos";
    private const string SemCasamento = "Cadastre o casamento antes de usar os documentos.";
    private const string FornecedorNaoEncontrado = "Fornecedor não encontrado.";
    private const string DocumentoNaoEncontrado = "Documento não encontrado.";
    private const int MaximoNome = 150;

    public async Task<Resultado<List<DocumentoResponse>>> ListarAsync(string usuarioId, int fornecedorId)
    {
        var (casamentoId, erro, mensagem) = await PrepararAsync(usuarioId);
        if (casamentoId is null) return Resultado<List<DocumentoResponse>>.Falha(erro!.Value, mensagem!);

        if (!await fornecedorRepository.ExistePorCasamentoAsync(casamentoId.Value, fornecedorId))
            return Resultado<List<DocumentoResponse>>.Falha(TipoErro.NaoEncontrado, FornecedorNaoEncontrado);

        var lista = await documentoRepository.ListarPorFornecedorAsync(fornecedorId);
        return Resultado<List<DocumentoResponse>>.Ok(lista.Select(Mapear).ToList());
    }

    public async Task<Resultado<DocumentoResponse>> EnviarAsync(
        string usuarioId, int fornecedorId, string nomeOriginal, TipoDocumento tipo, byte[] conteudo)
    {
        var (casamentoId, erro, mensagem) = await PrepararAsync(usuarioId);
        if (casamentoId is null) return Resultado<DocumentoResponse>.Falha(erro!.Value, mensagem!);

        if (!await fornecedorRepository.ExistePorCasamentoAsync(casamentoId.Value, fornecedorId))
            return Resultado<DocumentoResponse>.Falha(TipoErro.NaoEncontrado, FornecedorNaoEncontrado);

        if (!Enum.IsDefined(tipo))
            return Resultado<DocumentoResponse>.Falha(TipoErro.Invalido, "Tipo de documento inválido.");

        if (conteudo.Length == 0)
            return Resultado<DocumentoResponse>.Falha(TipoErro.Invalido, "O arquivo está vazio.");

        if (conteudo.Length > TamanhoMaximoBytes)
            return Resultado<DocumentoResponse>.Falha(TipoErro.Invalido, "O arquivo passa do limite de 10 MB.");

        var tipoMime = ArquivoAssinatura.Detectar(conteudo);
        if (tipoMime is null)
            return Resultado<DocumentoResponse>.Falha(TipoErro.Invalido,
                "Envie apenas PDF ou imagem (JPG, PNG ou WebP).");

        if (await documentoRepository.ContarPorFornecedorAsync(fornecedorId) >= MaximoPorFornecedor)
            return Resultado<DocumentoResponse>.Falha(TipoErro.Conflito,
                $"Cada fornecedor aceita até {MaximoPorFornecedor} documentos. Exclua algum para enviar outro.");

        var documento = new DocumentoFornecedor
        {
            FornecedorId = fornecedorId,
            Nome = LimparNome(nomeOriginal),
            Tipo = tipo,
            TipoMime = tipoMime,
            Tamanho = conteudo.Length,
            CriadoEm = DateTime.UtcNow,
            Conteudo = conteudo
        };

        documentoRepository.Adicionar(documento);
        await unitOfWork.SalvarAsync();

        return Resultado<DocumentoResponse>.Ok(new DocumentoResponse
        {
            Id = documento.Id,
            FornecedorId = documento.FornecedorId,
            Nome = documento.Nome,
            Tipo = documento.Tipo,
            Tamanho = documento.Tamanho,
            CriadoEm = documento.CriadoEm
        });
    }

    public async Task<Resultado<ArquivoParaDownload>> BaixarAsync(string usuarioId, int id)
    {
        var (casamentoId, erro, mensagem) = await PrepararAsync(usuarioId);
        if (casamentoId is null) return Resultado<ArquivoParaDownload>.Falha(erro!.Value, mensagem!);

        var arquivo = await documentoRepository.ObterArquivoAsync(casamentoId.Value, id);
        return arquivo is null
            ? Resultado<ArquivoParaDownload>.Falha(TipoErro.NaoEncontrado, DocumentoNaoEncontrado)
            : Resultado<ArquivoParaDownload>.Ok(new ArquivoParaDownload(arquivo.Nome, arquivo.TipoMime, arquivo.Conteudo));
    }

    public async Task<Resultado<bool>> ExcluirAsync(string usuarioId, int id)
    {
        var (casamentoId, erro, mensagem) = await PrepararAsync(usuarioId);
        if (casamentoId is null) return Resultado<bool>.Falha(erro!.Value, mensagem!);

        return await documentoRepository.ExcluirAsync(casamentoId.Value, id)
            ? Resultado<bool>.Ok(true)
            : Resultado<bool>.Falha(TipoErro.NaoEncontrado, DocumentoNaoEncontrado);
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

    // Só o nome do arquivo (sem pastas), sem caracteres de controle e com tamanho limitado
    private static string LimparNome(string? nomeOriginal)
    {
        var nome = Path.GetFileName((nomeOriginal ?? string.Empty).Replace('\\', '/'));
        nome = new string(nome.Where(c => !char.IsControl(c)).ToArray()).Trim();
        if (nome.Length == 0) nome = "documento";

        if (nome.Length > MaximoNome)
        {
            var extensao = Path.GetExtension(nome);
            extensao = extensao.Length <= 10 ? extensao : string.Empty;
            nome = nome[..(MaximoNome - extensao.Length)] + extensao;
        }

        return nome;
    }

    private static DocumentoResponse Mapear(DocumentoResumo d) => new()
    {
        Id = d.Id,
        FornecedorId = d.FornecedorId,
        Nome = d.Nome,
        Tipo = d.Tipo,
        Tamanho = d.Tamanho,
        CriadoEm = d.CriadoEm
    };
}
