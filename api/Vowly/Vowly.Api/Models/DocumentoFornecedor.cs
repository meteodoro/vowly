using Vowly.Api.Enums;

namespace Vowly.Api.Models;

public class DocumentoFornecedor
{
    public int Id { get; set; }

    // Nome original, só como dado de exibição (nunca vira caminho de arquivo)
    public string Nome { get; set; } = string.Empty;
    public TipoDocumento Tipo { get; set; }

    // Definido pela API a partir do conteúdo, não pelo que o navegador informou
    public string TipoMime { get; set; } = string.Empty;
    public long Tamanho { get; set; }
    public DateTime CriadoEm { get; set; }

    // bytea. As listagens nunca carregam este campo (usam projeção).
    public byte[] Conteudo { get; set; } = [];

    public int FornecedorId { get; set; }
    public Fornecedor Fornecedor { get; set; } = null!;
}