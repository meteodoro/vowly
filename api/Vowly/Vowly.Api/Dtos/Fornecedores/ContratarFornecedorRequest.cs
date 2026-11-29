using Vowly.Api.Dtos.Despesas;

namespace Vowly.Api.Dtos.Fornecedores;

public class ContratarFornecedorRequest
{
    /// Outro fornecedor da mesma categoria, que passa a "descartado" (opcional: contratação direta).
    public int? DescartadoId { get; set; }

    /// Dados da despesa criada na contratação. O FornecedorId é sempre o do escolhido.
    public required CriarDespesaRequest Despesa { get; set; }
}