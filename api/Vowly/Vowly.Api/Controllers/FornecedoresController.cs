using Microsoft.AspNetCore.Mvc;
using Vowly.Api.Dtos.Fornecedores;
using Vowly.Api.Services.Fornecedores;

namespace Vowly.Api.Controllers;

[ApiController]
[Route("api/fornecedores")]
public class FornecedoresController(IFornecedorService fornecedorService) : CasalControllerBase
{
    [HttpGet]
    public async Task<IActionResult> Listar()
    {
        var r = await fornecedorService.ListarAsync(UsuarioId);
        return r.Sucesso ? Ok(r.Valor) : Erro(r.Erro, r.Mensagem);
    }

    [HttpPost]
    public async Task<IActionResult> Criar(SalvarFornecedorRequest request)
    {
        var r = await fornecedorService.CriarAsync(UsuarioId, request);
        return r.Sucesso ? StatusCode(StatusCodes.Status201Created, r.Valor) : Erro(r.Erro, r.Mensagem);
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Atualizar(int id, SalvarFornecedorRequest request)
    {
        var r = await fornecedorService.AtualizarAsync(UsuarioId, id, request);
        return r.Sucesso ? Ok(r.Valor) : Erro(r.Erro, r.Mensagem);
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Excluir(int id)
    {
        var r = await fornecedorService.ExcluirAsync(UsuarioId, id);
        return r.Sucesso ? NoContent() : Erro(r.Erro, r.Mensagem);
    }

    // Contrata o fornecedor, descarta o outro (opcional) e cria a despesa, tudo numa gravação só
    [HttpPost("{id:int}/contratar")]
    public async Task<IActionResult> Contratar(int id, ContratarFornecedorRequest request)
    {
        var r = await fornecedorService.ContratarAsync(UsuarioId, id, request);
        return r.Sucesso ? Ok(r.Valor) : Erro(r.Erro, r.Mensagem);
    }
}