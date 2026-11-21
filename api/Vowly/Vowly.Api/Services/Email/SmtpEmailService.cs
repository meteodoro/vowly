using System.Net;
using System.Net.Mail;

namespace Vowly.Api.Services.Email;

// Envio por SMTP. Configuração (appsettings / user-secrets / variáveis de ambiente):
//   Email:Host, Email:Porta (587), Email:Usuario, Email:Senha, Email:Remetente
public class SmtpEmailService(IConfiguration configuracao) : IEmailService
{
    public async Task EnviarAsync(string para, string assunto, string corpoHtml)
    {
        var secao = configuracao.GetSection("Email");

        using var cliente = new SmtpClient(secao["Host"], secao.GetValue("Porta", 587))
        {
            EnableSsl = true,
            Credentials = new NetworkCredential(secao["Usuario"], secao["Senha"])
        };

        using var mensagem = new MailMessage(secao["Remetente"]!, para, assunto, corpoHtml)
        {
            IsBodyHtml = true
        };

        await cliente.SendMailAsync(mensagem);
    }
}