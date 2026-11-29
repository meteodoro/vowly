using System.ComponentModel.DataAnnotations;
using Vowly.Api.Enums;

namespace Vowly.Api.Dtos.Documentos;

public class EnviarDocumentoRequest
{
    [Required(ErrorMessage = "Escolha um arquivo.")]
    public IFormFile? Arquivo { get; set; }

    [EnumDataType(typeof(TipoDocumento))]
    public TipoDocumento Tipo { get; set; } = TipoDocumento.Outro;
}