using System.ComponentModel.DataAnnotations;
using Vowly.Api.Enums;

namespace Vowly.Api.Dtos.Convidados;

public class SalvarConvidadoRequest
{
    [Required]
    [StringLength(80)]
    public string Nome { get; set; } = string.Empty;

    public GrupoConvidado Grupo { get; set; } = GrupoConvidado.Outros;

    [Range(0, 10)]
    public int Acompanhantes { get; set; }

    public StatusConvite Status { get; set; } = StatusConvite.NaoConvidado;
}