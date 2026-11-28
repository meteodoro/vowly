using Microsoft.AspNetCore.Identity;

namespace Vowly.Api.Models;

public class Usuario : IdentityUser
{
    public string Nome { get; set; } = string.Empty;
    public Casamento? Casamento { get; set; }
    public Assinatura? Assinatura { get; set; }

    // Preferências da campainha de avisos (tudo ligado por padrão)
    public bool AvisarParcelas { get; set; } = true;
    public bool AvisarCompromissos { get; set; } = true;
    public bool AvisarTarefas { get; set; } = true;
}