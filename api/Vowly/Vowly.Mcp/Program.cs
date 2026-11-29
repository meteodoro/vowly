using Vowly.Mcp.Api;

var builder = WebApplication.CreateBuilder(args);

// O MCP não acessa o banco: ele chama a API do Vowly repassando o token do usuário
builder.Services.AddHttpContextAccessor();

builder.Services.AddHttpClient<VowlyApiClient>(cliente =>
{
    var urlApi = builder.Configuration["Vowly:ApiUrl"]
                 ?? throw new InvalidOperationException("Vowly:ApiUrl não configurada no appsettings.json.");

    cliente.BaseAddress = new Uri(urlApi);
});

// Stateless: cada requisição é independente, e o cabeçalho Authorization
// de cada chamada fica acessível pelo IHttpContextAccessor
builder.Services.AddMcpServer()
    .WithHttpTransport(opcoes => opcoes.Stateless = true)
    .WithToolsFromAssembly();

var app = builder.Build();

app.MapMcp("/mcp");

app.Run();