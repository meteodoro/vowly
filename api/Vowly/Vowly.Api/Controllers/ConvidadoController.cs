using Microsoft.AspNetCore.Mvc;
using Vowly.Api.Dtos.Convidados;
using Vowly.Api.Services.Convidados;

namespace Vowly.Api.Controllers;

[ApiController]
[Route("api/convidados")]
public class ConvidadosController(IConvidadoService convidadoService) : CasalControllerBase
{
    [HttpGet]
    public async Task<IActionResult> Listar()
    {
        var r = await convidadoService.ListarAsync(UsuarioId);
        return r.Sucesso ? Ok(r.Valor) : Erro(r.Erro, r.Mensagem);
    }

    [HttpPost]
    public async Task<IActionResult> Criar(SalvarConvidadoRequest request)
    {
        var r = await convidadoService.CriarAsync(UsuarioId, request);
        return r.Sucesso ? StatusCode(StatusCodes.Status201Created, r.Valor) : Erro(r.Erro, r.Mensagem);
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Atualizar(int id, SalvarConvidadoRequest request)
    {
        var r = await convidadoService.AtualizarAsync(UsuarioId, id, request);
        return r.Sucesso ? Ok(r.Valor) : Erro(r.Erro, r.Mensagem);
    }

    [HttpPatch("{id:int}/status")]
    public async Task<IActionResult> DefinirStatus(int id, DefinirStatusConviteRequest request)
    {
        var r = await convidadoService.DefinirStatusAsync(UsuarioId, id, request.Status);
        return r.Sucesso ? Ok(r.Valor) : Erro(r.Erro, r.Mensagem);
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Excluir(int id)
    {
        var r = await convidadoService.ExcluirAsync(UsuarioId, id);
        return r.Sucesso ? NoContent() : Erro(r.Erro, r.Mensagem);
    }
}