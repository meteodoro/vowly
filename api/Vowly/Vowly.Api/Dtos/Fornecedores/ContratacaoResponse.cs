using Vowly.Api.Dtos.Despesas;

namespace Vowly.Api.Dtos.Fornecedores;

public class ContratacaoResponse
{
    public required FornecedorResponse Escolhido { get; set; }
    public FornecedorResponse? Descartado { get; set; }
    public required DespesaResponse Despesa { get; set; }
}