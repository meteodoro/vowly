# Vowly Planner

Aplicativo web de planejamento de casamento: orçamento, despesas e parcelas, agenda, fornecedores, documentos e checklist de tarefas. Projeto de TCC.

Publicado em: https://vowlyplanner.onrender.com

## Tecnologias

| Camada | Tecnologia |
| --- | --- |
| Front | Angular 22 (componentes standalone, signals) e Tailwind CSS 4 |
| API | C# / ASP.NET Core, Identity, JWT, Entity Framework Core |
| Gateway | YARP (proxy reverso) |
| Banco | PostgreSQL 16 |
| Integração | Serviço MCP (`Vowly.Mcp`) |
| Publicação | Render (Docker) e Neon (PostgreSQL) |

## Como funciona

```
Angular (4200) -> proxy.conf.json (/api) -> Gateway YARP (5100) -> API (5266) -> PostgreSQL (5433)
```

O front só fala com o gateway. O gateway confere o JWT e o perfil e repassa à API, que valida de novo.

A documentação completa da API (endpoints, regras e decisões de projeto) está em [`docs/API.md`](docs/API.md).

## Estrutura do repositório

```
api/Vowly/
  Vowly.Api/         API e docker-compose.yml do banco
  Vowly.Api.Tests/   testes da API
  Vowly.Gateway/     gateway YARP
  Vowly.Mcp/         serviço MCP
web/                 front Angular
```

## Pré-requisitos

- .NET SDK (a versão do projeto) e a ferramenta do EF Core: `dotnet tool install --global dotnet-ef`
- Node.js e npm (o projeto usa npm 11)
- Docker (para o PostgreSQL)

## Rodando localmente

Os comandos abaixo são para o PowerShell, a partir da raiz do repositório.

### 1. Banco de dados

```powershell
cd api\Vowly\Vowly.Api
Copy-Item .env.example .env
```

Edite o `.env` e troque `POSTGRES_PASSWORD` por uma senha sua. Depois:

```powershell
docker compose up -d
```

O PostgreSQL fica em `localhost:5433`, banco `vowly`.

### 2. Segredos da API e do gateway

Os segredos ficam nos *user-secrets*, nunca no repositório. A chave JWT precisa ser **a mesma** na API e no gateway.

```powershell
# na pasta Vowly.Api
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Host=localhost;Port=5433;Database=vowly;Username=vowly;Password=<a senha do .env>"
dotnet user-secrets set "Jwt:Key" "<chave com pelo menos 32 caracteres>"
dotnet user-secrets set "Admin:Email" "<e-mail do administrador>"
dotnet user-secrets set "Admin:Senha" "<senha do administrador>"

# na pasta Vowly.Gateway
dotnet user-secrets set "Jwt:Key" "<a mesma chave da API>"
```

`Jwt:Issuer` e `Jwt:Audience` vêm dos arquivos `appsettings` e também precisam coincidir entre os dois projetos.

### 3. Migrations

A API **não** aplica as migrations sozinha. Na pasta `Vowly.Api`:

```powershell
dotnet ef database update
```

Na primeira execução, a API também cria o usuário administrador com os dados de `Admin:Email` e `Admin:Senha`.

### 4. API, gateway e front

Em três terminais:

```powershell
# API (porta 5266)
cd api\Vowly\Vowly.Api
dotnet run --launch-profile http

# Gateway (porta 5100)
cd api\Vowly\Vowly.Gateway
dotnet run

# Front (porta 4200)
cd web
npm install
npm start
```

Abra http://localhost:4200.

## Usando o sistema

1. Crie uma conta em **Criar conta** e cadastre o casamento (onboarding em 4 passos).
2. Os módulos Fornecedores, Documentos e Tarefas são **Premium**. Para testar, abra **Assinatura** e assine o Premium: o pagamento é simulado e nenhuma cobrança real é feita.
3. O plano gratuito permite até 20 despesas.
4. O link de recuperação de senha, em desenvolvimento, aparece no log da API (os e-mails não são enviados).

## Testes

```powershell
# API
cd api\Vowly
dotnet test

# Front
cd web
npm test
```

## Publicação

Três serviços Docker no Render, todos do mesmo repositório, e o banco no Neon. Cada push na branch principal dispara o deploy.

| Serviço | Dockerfile |
| --- | --- |
| Gateway | `api/Vowly/Vowly.Gateway/Dockerfile` |
| API | `api/Vowly/Vowly.Api/Dockerfile` |
| MCP | `api/Vowly/Vowly.Mcp/Dockerfile` |

As variáveis de ambiente ficam só no Render (a lista está em `docs/API.md`, seção "Publicação e infraestrutura").

**Atenção:** como a API não aplica migrations ao iniciar, depois de criar uma migration nova é preciso aplicá-la ao banco do Neon:

```powershell
dotnet ef database update --connection "<connection string do Neon>"
```

Os planos gratuitos suspendem os serviços por inatividade; o primeiro acesso depois de um tempo parado pode demorar.

## Fora do escopo (trabalhos futuros)

Pagamento real do Premium, entrar com Google, páginas legais e LGPD, revogação do token ao trocar a senha e tela de categorias. A lista completa está em `docs/API.md`.
