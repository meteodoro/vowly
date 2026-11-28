using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Vowly.Api.Dtos.Contas;
using Vowly.Api.Services.Contas;

namespace Vowly.Api.Controllers;

[ApiController]
[Route("api/preferencias")]
[Authorize]
public class PreferenciasController(IContaService contaService) : VowlyControllerBase
{
    [HttpGet]
    public async Task<IActionResult> Obter()
    {
        var r = await contaService.ObterPreferenciasAsync(UsuarioId);
        return r.Sucesso ? Ok(r.Valor) : Erro(r.Erro, r.Mensagem);
    }

    [HttpPut]
    public async Task<IActionResult> Atualizar(PreferenciasAvisosRequest request)
    {
        var r = await contaService.AtualizarPreferenciasAsync(UsuarioId, request);
        return r.Sucesso ? Ok(r.Valor) : Erro(r.Erro, r.Mensagem);
    }
}