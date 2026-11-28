using System.Net;
using Microsoft.AspNetCore.Identity;
using Vowly.Api.Dtos.Auth;
using Vowly.Api.Enums;
using Vowly.Api.Models;
using Vowly.Api.Services.Comum;
using Vowly.Api.Services.Email;

namespace Vowly.Api.Services.Auth;

public interface IAuthService
{
    Task<Resultado<AuthResponse>> RegistrarAsync(RegistrarRequest request);
    Task<Resultado<AuthResponse>> LoginAsync(LoginRequest request);
    Task EsqueciSenhaAsync(EsqueciSenhaRequest request);
    Task<Resultado<bool>> RedefinirSenhaAsync(RedefinirSenhaRequest request);
}

public class AuthService(
    UserManager<Usuario> userManager,
    ITokenService tokenService,
    IEmailService emailService,
    IConfiguration configuracao,
    ILogger<AuthService> logger) : IAuthService
{
    private const string MensagemLinkInvalido = "Link inválido ou expirado. Peça um novo.";
    
    public async Task<Resultado<AuthResponse>> RegistrarAsync(RegistrarRequest request)
    {
        var usuario = new Usuario
        {
            UserName = request.Email,
            Email = request.Email,
            Nome = request.Nome.Trim()
            
        };

        var resultado = await userManager.CreateAsync(usuario, request.Senha);

        if (!resultado.Succeeded)
        {
            var emailEmUso = resultado.Errors.Any(e => e.Code is "DuplicateUserName" or "DuplicateEmail");

            var mensagem = emailEmUso
                ? "Este e-mail já está cadastrado."
                : string.Join(" ", resultado.Errors.Select(e => e.Description));

            return Resultado<AuthResponse>.Falha(TipoErro.Invalido, mensagem);
        }

        var perfilResultado = await userManager.AddToRoleAsync(usuario, Perfis.Casal);
        if (!perfilResultado.Succeeded)
        {
            // Não deixa um usuário sem perfil no banco
            await userManager.DeleteAsync(usuario);

            return Resultado<AuthResponse>.Falha(TipoErro.ErroInterno,
                "Não foi possível concluir o cadastro. Tente novamente.");
        }

        return Resultado<AuthResponse>.Ok(tokenService.GerarToken(usuario, [Perfis.Casal]));
    }

    public async Task<Resultado<AuthResponse>> LoginAsync(LoginRequest request)
    {
        var usuario = await userManager.FindByEmailAsync(request.Email);

        if (usuario is null || !await userManager.CheckPasswordAsync(usuario, request.Senha))
            return Resultado<AuthResponse>.Falha(TipoErro.NaoAutorizado, "E-mail ou senha inválidos.");

        var perfis = await userManager.GetRolesAsync(usuario);

        return Resultado<AuthResponse>.Ok(tokenService.GerarToken(usuario, perfis));
    }
    
    public async Task EsqueciSenhaAsync(EsqueciSenhaRequest request)
    {
        // A resposta da API é a mesma exista o e-mail ou não (não revela quais e-mails têm conta).
        var usuario = await userManager.FindByEmailAsync(request.Email);
        if (usuario?.Email is null) return;

        try
        {
            var token = await userManager.GeneratePasswordResetTokenAsync(usuario);

            var urlSite = configuracao["App:UrlSite"]?.TrimEnd('/');
            var link = $"{urlSite}/redefinir-senha?email={Uri.EscapeDataString(usuario.Email)}&token={Uri.EscapeDataString(token)}";

            var corpo = $"""
                <p>Olá, {WebUtility.HtmlEncode(usuario.Nome)}!</p>
                <p>Recebemos um pedido para criar uma nova senha na sua conta do Vowly Planner.</p>
                <p><a href="{link}">Criar nova senha</a></p>
                <p>O link vale por tempo limitado. Se não foi você, é só ignorar este e-mail: sua senha continua a mesma.</p>
                """;

            await emailService.EnviarAsync(usuario.Email, "Redefinir sua senha - Vowly Planner", corpo);
        }
        catch (Exception ex)
        {
            // Falha de envio não pode mudar a resposta (senão revelaria que o e-mail existe).
            logger.LogError(ex, "Falha ao enviar o e-mail de redefinição de senha.");
        }
    }

    public async Task<Resultado<bool>> RedefinirSenhaAsync(RedefinirSenhaRequest request)
    {
        var usuario = await userManager.FindByEmailAsync(request.Email);
        if (usuario is null)
            return Resultado<bool>.Falha(TipoErro.Invalido, MensagemLinkInvalido);

        var resultado = await userManager.ResetPasswordAsync(usuario, request.Token, request.NovaSenha);

        if (resultado.Succeeded)
            return Resultado<bool>.Ok(true); // o Identity renova o SecurityStamp: o mesmo link não funciona de novo

        // Token inválido, expirado ou já usado: mesma mensagem para os três
        if (resultado.Errors.Any(e => e.Code == "InvalidToken"))
            return Resultado<bool>.Falha(TipoErro.Invalido, MensagemLinkInvalido);

        // Senha fora da política (ex.: sem número, se você exigir)
        return Resultado<bool>.Falha(TipoErro.Invalido, string.Join(" ", resultado.Errors.Select(e => e.Description)));
    }
}
