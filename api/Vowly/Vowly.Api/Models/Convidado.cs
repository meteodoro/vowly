using Vowly.Api.Enums;

namespace Vowly.Api.Models;

public class Convidado
{
    public int Id { get; set; }
    public string Nome { get; set; } = string.Empty;
    public GrupoConvidado Grupo { get; set; } = GrupoConvidado.Outros;

    // Pessoas que vêm junto (a pessoa convidada não conta aqui)
    public int Acompanhantes { get; set; }
    public StatusConvite Status { get; set; } = StatusConvite.NaoConvidado;

    public int CasamentoId { get; set; }
    public Casamento Casamento { get; set; } = null!;
}