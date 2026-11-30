using Vowly.Api.Enums;

namespace Vowly.Api.Dtos.Convidados;

public class ConvidadoResponse
{
    public int Id { get; set; }
    public string Nome { get; set; } = string.Empty;
    public GrupoConvidado Grupo { get; set; }
    public int Acompanhantes { get; set; }
    public StatusConvite Status { get; set; }
}