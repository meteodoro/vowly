using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Vowly.Api.Dtos.Contas;
using Vowly.Api.Enums;
using Vowly.Api.Services.Contas;

namespace Vowly.Api.Controllers;

[ApiController]
[Route("api/perfil")]
[Authorize] // qualquer pessoa logada (Casal ou Admin)
public class PerfilController(IContaService contaService) : VowlyControllerBase
{
    [HttpPut]
    public async Task<IActionResult> AtualizarNome(AtualizarNomeRequest request)
    {
        var r = await contaService.AtualizarNomeAsync(UsuarioId, request);
        return r.Sucesso ? Ok(r.Valor) : Erro(r.Erro, r.Mensagem);
    }

    [HttpPost("senha")]
    public async Task<IActionResult> AlterarSenha(AlterarSenhaRequest request)
    {
        var r = await contaService.AlterarSenhaAsync(UsuarioId, request);
        return r.Sucesso ? NoContent() : Erro(r.Erro, r.Mensagem);
    }

    // Só o casal apaga a própria conta (evita apagar o administrador por engano)
    [HttpDelete]
    [Authorize(Roles = Perfis.Casal)]
    public async Task<IActionResult> Excluir(ExcluirContaRequest request)
    {
        var r = await contaService.ExcluirContaAsync(UsuarioId, request);
        return r.Sucesso ? NoContent() : Erro(r.Erro, r.Mensagem);
    }
}