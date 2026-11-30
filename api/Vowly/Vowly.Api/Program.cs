using System.Text;
using System.Text.Json.Serialization;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Vowly.Api.Data;
using Vowly.Api.Dtos.Comum;
using Vowly.Api.Middleware;
using Vowly.Api.Models;
using Vowly.Api.Repositories.Casamentos;
using Vowly.Api.Repositories.Comum;
using Vowly.Api.Services.Casamentos;
using Vowly.Api.Repositories.Categorias;
using Vowly.Api.Services.Categorias;
using Vowly.Api.Repositories.Assinaturas;
using Vowly.Api.Repositories.Despesas;
using Vowly.Api.Repositories.Fornecedores;
using Vowly.Api.Services.Despesas;
using Vowly.Api.Repositories.Parcelas;
using Vowly.Api.Services.Parcelas;
using Vowly.Api.Repositories.Compromissos;
using Vowly.Api.Services.Compromissos;
using Vowly.Api.Repositories.Cobrancas;
using Vowly.Api.Services.Assinaturas;
using Vowly.Api.Services.Dashboard;
using Vowly.Api.Services.Relatorios;
using Vowly.Api.Services.Auth;
using Vowly.Api.Services.Comum;
using Vowly.Api.Services.Email;
using Microsoft.AspNetCore.HttpOverrides;
using Vowly.Api.Repositories.Contas;
using Vowly.Api.Repositories.Documentos;
using Vowly.Api.Repositories.Tarefas;
using Vowly.Api.Services.Contas;
using Vowly.Api.Services.Documentos;
using Vowly.Api.Services.Fornecedores;
using Vowly.Api.Services.Tarefas;
using Vowly.Api.Repositories.Convidados;
using Vowly.Api.Services.Convidados;


namespace Vowly.Api;

public class Program
{
    public static async Task Main(string[] args)
    {
        var builder = WebApplication.CreateBuilder(args);

        var stringConexao = builder.Configuration.GetConnectionString("DefaultConnection");
        if (string.IsNullOrWhiteSpace(stringConexao))
            throw new InvalidOperationException(
                "ConnectionStrings:DefaultConnection não configurada. Use user-secrets ou a variável ConnectionStrings__DefaultConnection.");

        builder.Services.AddDbContext<AppDbContext>(options => options.UseNpgsql(stringConexao));

        builder.Services.AddIdentityCore<Usuario>(options =>
            {
                options.User.RequireUniqueEmail = true;
                options.Password.RequiredLength = 8;
                options.Password.RequireDigit = false;
                options.Password.RequireUppercase = false;
                options.Password.RequireLowercase = false;
                options.Password.RequireNonAlphanumeric = false;
            })
            .AddRoles<IdentityRole>()
            .AddEntityFrameworkStores<AppDbContext>()
            .AddDefaultTokenProviders();

        var chaveJwt = builder.Configuration["Jwt:Key"]
                       ?? throw new InvalidOperationException("Jwt:Key não configurada. Use dotnet user-secrets.");

        builder.Services.AddAuthentication(options =>
            {
                options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
                options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
            })
            .AddJwtBearer(options =>
            {
                options.TokenValidationParameters = new TokenValidationParameters
                {
                    ValidateIssuer = true,
                    ValidateAudience = true,
                    ValidateLifetime = true,
                    ValidateIssuerSigningKey = true,
                    ValidIssuer = builder.Configuration["Jwt:Issuer"],
                    ValidAudience = builder.Configuration["Jwt:Audience"],
                    IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(chaveJwt))
                };
            });

        builder.Services.Configure<OpcoesPlano>(builder.Configuration.GetSection(OpcoesPlano.Secao));
        builder.Services.Configure<OpcoesEmpresa>(builder.Configuration.GetSection(OpcoesEmpresa.Secao));
        builder.Services.Configure<DataProtectionTokenProviderOptions>(o => o.TokenLifespan = TimeSpan.FromHours(1));

        // Repositórios
        builder.Services.AddScoped<IUnitOfWork, UnitOfWork>();
        builder.Services.AddScoped<ICasamentoRepository, CasamentoRepository>();
        builder.Services.AddScoped<ICategoriaRepository, CategoriaRepository>();
        builder.Services.AddScoped<IDespesaRepository, DespesaRepository>();
        builder.Services.AddScoped<IFornecedorRepository, FornecedorRepository>();
        builder.Services.AddScoped<IAssinaturaRepository, AssinaturaRepository>();
        builder.Services.AddScoped<IParcelaRepository, ParcelaRepository>();
        builder.Services.AddScoped<ICompromissoRepository, CompromissoRepository>();
        builder.Services.AddScoped<ICobrancaRepository, CobrancaRepository>();
        builder.Services.AddScoped<IContaRepository, ContaRepository>(); 
        builder.Services.AddScoped<IDocumentoFornecedorRepository, DocumentoFornecedorRepository>();
        builder.Services.AddScoped<IConvidadoRepository, ConvidadoRepository>();



        // Services
        builder.Services.AddScoped<ITokenService, TokenService>();
        builder.Services.AddScoped<IAuthService, AuthService>();
        builder.Services.AddScoped<ICasamentoService, CasamentoService>();
        builder.Services.AddScoped<ICategoriaService, CategoriaService>();
        builder.Services.AddScoped<IDespesaService, DespesaService>();
        builder.Services.AddScoped<IParcelaService, ParcelaService>();
        builder.Services.AddScoped<IAssinaturaService, AssinaturaService>();
        builder.Services.AddScoped<IResumoFinanceiroService, ResumoFinanceiroService>();
        builder.Services.AddScoped<ICompromissoService, CompromissoService>();
        builder.Services.AddScoped<IRelatorioEmpresaService, RelatorioEmpresaService>();
        builder.Services.AddScoped<IContaService, ContaService>();
        builder.Services.AddScoped<IExigenciaPremium, ExigenciaPremium>();
        builder.Services.AddScoped<IFornecedorService, FornecedorService>();
        builder.Services.AddScoped<ITarefaRepository, TarefaRepository>();
        builder.Services.AddScoped<ITarefaService, TarefaService>();
        builder.Services.AddScoped<IDocumentoService, DocumentoService>();
        builder.Services.AddScoped<IConvidadoService, ConvidadoService>();

        
        builder.Services.Configure<ForwardedHeadersOptions>(o =>
            o.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto);

        
        var provedorEmail = builder.Configuration["Email:Provedor"];

        if (builder.Environment.IsDevelopment()
            || string.Equals(provedorEmail, "Log", StringComparison.OrdinalIgnoreCase))
            builder.Services.AddScoped<IEmailService, LogEmailService>();
        else
            builder.Services.AddScoped<IEmailService, SmtpEmailService>();

        builder.Services.AddExceptionHandler<GlobalExceptionHandler>();
        builder.Services.AddProblemDetails();
        
        // Limite de tentativas: 5 pedidos a cada 15 minutos por IP nos dois endpoints
        builder.Services.AddRateLimiter(o =>
        {
            o.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
            o.AddPolicy("recuperacao-senha", contexto =>
                RateLimitPartition.GetFixedWindowLimiter(
                    contexto.Connection.RemoteIpAddress?.ToString() ?? "desconhecido",
                    _ => new FixedWindowRateLimiterOptions { PermitLimit = 5, Window = TimeSpan.FromMinutes(15) }));
        });

        builder.Services.AddControllers()
            .AddJsonOptions(o => o.JsonSerializerOptions.Converters.Add(
                new JsonStringEnumConverter(allowIntegerValues: false)))
            .ConfigureApiBehaviorOptions(o =>
                o.InvalidModelStateResponseFactory = contexto =>
                    new BadRequestObjectResult(ErrosDeValidacao.Montar(contexto.ModelState)));

        builder.Services.AddOpenApi();

        var app = builder.Build();
        
        app.UseForwardedHeaders();
        
        await IdentitySeeder.SemearAsync(app.Services, app.Configuration);
        
        app.UseExceptionHandler();

        app.UseStatusCodePages(async contexto =>
        {
            var resposta = contexto.HttpContext.Response;

            var mensagem = resposta.StatusCode switch
            {
                StatusCodes.Status401Unauthorized => "Você precisa entrar para acessar este recurso.",
                StatusCodes.Status403Forbidden => "Você não tem permissão para acessar este recurso.",
                StatusCodes.Status404NotFound => "Rota não encontrada.",
                StatusCodes.Status405MethodNotAllowed => "Método HTTP não permitido para esta rota.",
                StatusCodes.Status415UnsupportedMediaType => "Tipo de conteúdo não suportado. Envie o corpo em JSON.",
                StatusCodes.Status429TooManyRequests => "Muitas tentativas. Aguarde alguns minutos e tente novamente.",
                _ => "Não foi possível processar a requisição."
            };

            await resposta.WriteAsJsonAsync(new ErroResponse() { Mensagem = mensagem });
        });

        if (app.Environment.IsDevelopment())
        {
            app.MapOpenApi();
        }

        app.UseHttpsRedirection();

        app.UseAuthentication();
        app.UseAuthorization();
        
        app.UseRateLimiter();

        app.MapControllers();

        app.Run();
    }
}