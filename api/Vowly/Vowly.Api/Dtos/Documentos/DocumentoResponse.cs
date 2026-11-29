using Vowly.Api.Enums;

namespace Vowly.Api.Dtos.Documentos;

public class DocumentoResponse
{
    public int Id { get; set; }
    public int FornecedorId { get; set; }
    public string Nome { get; set; } = string.Empty;
    public TipoDocumento Tipo { get; set; }
    public long Tamanho { get; set; }
    public DateTime CriadoEm { get; set; }
}