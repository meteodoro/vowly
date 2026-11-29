using Microsoft.AspNetCore.Mvc;
using Vowly.Api.Dtos.Documentos;
using Vowly.Api.Services.Documentos;

namespace Vowly.Api.Controllers;

[ApiController]
[Route("api")]
public class DocumentosController(IDocumentoService documentoService) : CasalControllerBase
{
    // Folga de 1 MB sobre os 10 MB do arquivo, para os campos do multipart
    private const long LimiteDaRequisicao = DocumentoService.TamanhoMaximoBytes + 1024 * 1024;

    [HttpGet("fornecedores/{fornecedorId:int}/documentos")]
    public async Task<IActionResult> Listar(int fornecedorId)
    {
        var r = await documentoService.ListarAsync(UsuarioId, fornecedorId);
        return r.Sucesso ? Ok(r.Valor) : Erro(r.Erro, r.Mensagem);
    }

    [HttpPost("fornecedores/{fornecedorId:int}/documentos")]
    [RequestSizeLimit(LimiteDaRequisicao)]
    [RequestFormLimits(MultipartBodyLengthLimit = LimiteDaRequisicao)]
    public async Task<IActionResult> Enviar(int fornecedorId, [FromForm] EnviarDocumentoRequest request)
    {
        var arquivo = request.Arquivo!;
        if (arquivo.Length > DocumentoService.TamanhoMaximoBytes)
            return BadRequest(new { mensagem = "O arquivo passa do limite de 10 MB." });

        using var memoria = new MemoryStream((int)arquivo.Length);
        await arquivo.CopyToAsync(memoria);

        var r = await documentoService.EnviarAsync(
            UsuarioId, fornecedorId, arquivo.FileName, request.Tipo, memoria.ToArray());

        return r.Sucesso ? StatusCode(StatusCodes.Status201Created, r.Valor) : Erro(r.Erro, r.Mensagem);
    }

    [HttpGet("documentos/{id:int}/download")]
    public async Task<IActionResult> Baixar(int id)
    {
        var r = await documentoService.BaixarAsync(UsuarioId, id);
        if (!r.Sucesso) return Erro(r.Erro, r.Mensagem);

        // O navegador não deve "adivinhar" outro tipo para o conteúdo
        Response.Headers["X-Content-Type-Options"] = "nosniff";
        return File(r.Valor!.Conteudo, r.Valor.TipoMime, r.Valor.Nome);
    }

    [HttpDelete("documentos/{id:int}")]
    public async Task<IActionResult> Excluir(int id)
    {
        var r = await documentoService.ExcluirAsync(UsuarioId, id);
        return r.Sucesso ? NoContent() : Erro(r.Erro, r.Mensagem);
    }
}
