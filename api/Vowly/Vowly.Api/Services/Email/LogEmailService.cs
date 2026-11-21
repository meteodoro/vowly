namespace Vowly.Api.Services.Email;

// Só para desenvolvimento: em vez de enviar, escreve o e-mail no log (o link aparece no console).
// Em produção, troque por SmtpEmailService (ou SendGrid, SES etc.) no Program.cs.
public class LogEmailService(ILogger<LogEmailService> logger) : IEmailService
{
    public Task EnviarAsync(string para, string assunto, string corpoHtml)
    {
        logger.LogInformation("E-mail para {Para} | {Assunto}\n{Corpo}", para, assunto, corpoHtml);
        return Task.CompletedTask;
    }
}