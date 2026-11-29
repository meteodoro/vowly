using Microsoft.AspNetCore.Mvc;
using Vowly.Api.Dtos.Tarefas;
using Vowly.Api.Services.Tarefas;

namespace Vowly.Api.Controllers;

[ApiController]
[Route("api/tarefas")]
public class TarefasController(ITarefaService tarefaService) : CasalControllerBase
{
    [HttpGet]
    public async Task<IActionResult> Listar()
    {
        var r = await tarefaService.ListarAsync(UsuarioId);
        return r.Sucesso ? Ok(r.Valor) : Erro(r.Erro, r.Mensagem);
    }

    [HttpPost]
    public async Task<IActionResult> Criar(SalvarTarefaRequest request)
    {
        var r = await tarefaService.CriarAsync(UsuarioId, request);
        return r.Sucesso ? StatusCode(StatusCodes.Status201Created, r.Valor) : Erro(r.Erro, r.Mensagem);
    }

    // Cria várias de uma vez (checklist pronto). Devolve só as criadas; repetidas são ignoradas.
    [HttpPost("lote")]
    public async Task<IActionResult> CriarLote(CriarTarefasLoteRequest request)
    {
        var r = await tarefaService.CriarLoteAsync(UsuarioId, request);
        return r.Sucesso ? Ok(r.Valor) : Erro(r.Erro, r.Mensagem);
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Atualizar(int id, SalvarTarefaRequest request)
    {
        var r = await tarefaService.AtualizarAsync(UsuarioId, id, request);
        return r.Sucesso ? Ok(r.Valor) : Erro(r.Erro, r.Mensagem);
    }

    [HttpPatch("{id:int}/conclusao")]
    public async Task<IActionResult> DefinirConclusao(int id, DefinirConclusaoRequest request)
    {
        var r = await tarefaService.DefinirConclusaoAsync(UsuarioId, id, request.Concluida);
        return r.Sucesso ? Ok(r.Valor) : Erro(r.Erro, r.Mensagem);
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Excluir(int id)
    {
        var r = await tarefaService.ExcluirAsync(UsuarioId, id);
        return r.Sucesso ? NoContent() : Erro(r.Erro, r.Mensagem);
    }
}