# Vowly Planner – Documentação da API

Nov 28, 2026 · @duda

## Visão geral e arquitetura

O Vowly Planner é um aplicativo de planejamento de casamento: o front Angular fala somente com um gateway, que confere o token e repassa as chamadas à API. A API guarda tudo em PostgreSQL.

&#91;embedded content: arquitetura · 4 componentes e as rotas do gateway\]

O gateway é a porta de entrada: confere o JWT e o perfil antes de repassar, e a API valida de novo. Quando não alcança a API, responde 502, 503 ou 504 no mesmo formato JSON dos erros da API, e toda resposta leva o cabeçalho `X-Gateway: Vowly.Gateway`.

**Tecnologias.** Front em Angular (componentes standalone, signals) com Tailwind v4. API em ASP.NET Core com Identity, JWT, EF Core e PostgreSQL 16. Gateway com YARP.

**Módulos.** Autenticação e conta, casamento e categorias, despesas e parcelas, compromissos, assinatura, resumo financeiro, fornecedores, documentos e tarefas. Os três últimos são Premium.

**Configuração.** `Jwt:Key`, `Issuer` e `Audience` precisam ser iguais no gateway e na API (user-secrets em cada projeto; em produção, a mesma variável nos dois). Atrás do gateway a API só enxerga o IP dele, por isso usa `UseForwardedHeaders` para o limitador de tentativas.

## Convenções da API

Toda a API fala JSON em camelCase, exige o cabeçalho `Authorization: Bearer <token>` (exceto em `/api/auth`) e responde erros sempre no mesmo formato.

**Autenticação e perfis.** O login devolve um JWT. O perfil `Casal` acessa os módulos do casamento; o perfil `Admin` acessa só `/api/admin` e o próprio perfil. O gateway e a API conferem o token e o perfil, cada um por conta própria (defesa em profundidade). A senha tem no mínimo 8 caracteres, sem exigência de dígito, maiúscula ou símbolo.

**Formato dos dados**

- Datas: `yyyy-MM-dd`. Data e hora: UTC com `Z`; a API interpreta a hora recebida como horário de Brasília (UTC-3).
- Valores em reais, com 2 casas decimais.
- Enums viajam como texto (por exemplo `APagar`, `Contratado`); números são recusados.
- Campos de texto opcionais vazios são gravados como `null`; textos são aparados nas pontas.

**Formato dos erros.** O corpo é `{ "mensagem": "...", "erros": { "campo": ["..."] } }`. O campo `erros` só aparece em falhas de validação (400).

| Código | Quando acontece |
| --- | --- |
| 200 / 201 / 204 | Sucesso, recurso criado, sucesso sem corpo |
| 400 | Validação ou regra de negócio violada (inclui senha errada) |
| 401 | Token ausente, inválido ou expirado; o front encerra a sessão |
| 403 | Perfil sem permissão ou recurso Premium no plano gratuito |
| 404 | Recurso inexistente ou de outro casal |
| 409 | Conflito de estado (casamento já existe, limite de despesas, fornecedor já contratado) |
| 429 | Muitas tentativas nas rotas de recuperação de senha |
| 502 / 503 / 504 | Gateway não alcança a API |

Uma decisão de projeto importa aqui: erros de senha respondem 400 e nunca 401, porque o front trata 401 como sessão expirada e deslogaria a pessoa.

**Planos.** O plano gratuito permite até 20 despesas; os recursos Premium (fornecedores, documentos e tarefas) respondem 403 a quem não tem Premium vigente.

| Recurso | Gratuito | Premium |
| --- | --- | --- |
| Casamento, categorias, despesas, parcelas, compromissos, resumo | Sim (despesas limitadas a 20) | Sim, sem limite |
| Fornecedores e documentos | 403 | Sim |
| Tarefas e checklist | 403 | Sim |

## Autenticação, perfil e conta

A conta é gerida pelo ASP.NET Identity; o login devolve um JWT (com `expiraEm`) que o front guarda no `localStorage` ("lembrar de mim") ou no `sessionStorage`. As rotas `/api/auth/**` são anônimas; `/api/perfil` e `/api/preferencias` exigem login.

| Método e rota | Função | Resposta |
| --- | --- | --- |
| `POST /api/auth/registrar` | Cria a conta (nome de 2 a 60 caracteres, e-mail, senha) | Sessão ou 400 |
| `POST /api/auth/login` | Autentica | Sessão ou 400 "E-mail ou senha inválidos." |
| `POST /api/auth/esqueci-senha` | Envia o link de recuperação | 204 sempre, exista ou não o e-mail |
| `POST /api/auth/redefinir-senha` | Define a nova senha (`email`, `token`, `novaSenha`) | 204 ou 400 |
| `PUT /api/perfil` | Altera o nome | Perfil atualizado |
| `POST /api/perfil/senha` | Troca a senha (`senhaAtual`, `novaSenha`) | 204 ou 400 |
| `DELETE /api/perfil` | Exclui a conta e todos os dados (`senha` no corpo); só perfil Casal | 204 ou 400 |
| `GET /api/preferencias` | Lê os avisos ligados | `{ parcelas, compromissos, tarefas }` |
| `PUT /api/preferencias` | Grava os avisos | Preferências atualizadas |

**Recuperação de senha.** O token é do Identity, vale 1 hora e só serve uma vez. O link do e-mail aponta para `{App:UrlSite}/redefinir-senha`; em desenvolvimento o e-mail vai para o log, em produção sai por SMTP. As duas rotas aceitam 5 requisições a cada 15 minutos por IP (429 depois disso).

**Troca de senha.** A senha nova precisa ser diferente da atual. Senha atual errada responde 400, não 401.

**Exclusão de conta.** Exige a senha e roda numa transação: apaga primeiro as despesas (as parcelas saem em cascata) e depois o usuário, de onde o banco remove casamento, categorias, fornecedores, documentos, compromissos, tarefas, assinatura e cobranças. A ordem importa porque a relação Categoria → Despesa é `Restrict`.

**Preferências.** São três colunas booleanas em `Usuario`, ligadas por padrão (inclusive nas contas antigas, via migration), e valem por usuário, não por navegador.

## Casamento e categorias

Cada usuário tem um único casamento, e todos os outros módulos dependem dele. Sem casamento cadastrado, os módulos respondem 404 e o front leva a pessoa ao onboarding.

| Método e rota | Função | Resposta |
| --- | --- | --- |
| `GET /api/casamento` | Lê o casamento | 200 ou 404 se ainda não existe |
| `POST /api/casamento` | Cria o casamento e as 6 categorias padrão | 201 ou 409 se já existe |
| `PUT /api/casamento` | Atualiza todos os campos | 200 |
| `GET /api/categorias` | Lista as categorias do casamento | 200 |

Campos do casamento: `nomeNoivo1` e `nomeNoivo2` (obrigatórios, até 100), `dataPrevista` (`yyyy-MM-dd`), `localNome` e `cidade` (opcionais, até 100) e `orcamentoTotal` (de 0,01 a 999.999.999,99).

As categorias padrão são Buffet, Vestido, Decoração, Fotografia, Música e Local. A API também oferece cadastro, renomeação e exclusão de categorias; excluir uma categoria com despesas responde 409. O front ainda não tem tela para isso.

Duas regras deliberadas: o orçamento pode ser reduzido abaixo do valor já comprometido (a tela inicial mostra o excedente), e a data prevista aceita qualquer data, inclusive passada.

## Despesas e parcelas

Toda despesa nasce com parcelas: uma despesa à vista é uma despesa com 1 parcela. Assim o vencimento mora sempre na parcela e a despesa não precisa de campo de data.

| Método e rota | Função |
| --- | --- |
| `GET /api/despesas` | Lista despesas (filtros opcionais de categoria e status) |
| `GET /api/despesas/{id}` | Detalha uma despesa |
| `POST /api/despesas` | Cria a despesa e as parcelas na mesma transação |
| `PUT /api/despesas/{id}` | Atualiza a despesa |
| `DELETE /api/despesas/{id}` | Exclui a despesa; as parcelas saem em cascata |
| `GET /api/parcelas` | Todas as parcelas, ou as de um mês com `?mes=&ano=` (mês 1 a 12, ano 2000 a 2100, os dois juntos) |
| `GET /api/parcelas/pendentes?dias=` | Parcelas atrasadas ou a vencer |
| `POST /api/parcelas/{id}/pagar` | Marca como paga (corpo opcional `{ dataPagamento }`) |
| `POST /api/parcelas/{id}/desfazer-pagamento` | Desfaz o pagamento; 409 se não estava paga |

**Criação.** O corpo traz `descricao` (até 150), `valorTotal`, `categoriaId`, `fornecedorId` (opcional), `observacoes` (até 500), `quantidadeParcelas` (1 a 60), `primeiroVencimento` e `status`. O status do pedido só pode ser `APagar` ou `Paga`, e `Paga` só vale à vista: a parcela nasce paga, com data de pagamento igual a hoje. Uma despesa parcelada começa como `EmPagamento`. A categoria e o fornecedor precisam ser do mesmo casamento.

**Divisão em parcelas.** O valor é dividido em centavos e a diferença fica na última parcela. O valor total não pode ser menor que R$ 0,01 por parcela.

**Edição.** Numa despesa parcelada o valor não muda (409) e o status acompanha as parcelas. Numa despesa à vista a API atualiza valor, vencimento e status, inclusive na parcela.

**Status.** A API guarda `APagar`, `EmPagamento` e `Paga`. O status "atrasada" não existe na API: o front o calcula (despesa não paga com `proximoVencimento` anterior a hoje). A resposta traz `proximoVencimento`, o menor vencimento em aberto, ou o da última parcela quando tudo está pago. Pagar ou desfazer uma parcela recalcula o status da despesa.

**Limite do plano gratuito.** Com 20 despesas já cadastradas, o `POST /api/despesas` responde 409 com a mensagem do limite. No Premium o limite não existe.

## Compromissos (agenda)

Os compromissos são a agenda do casal: reuniões, provas, degustações, visitas e pagamentos.

| Método e rota | Função |
| --- | --- |
| `GET /api/compromissos` | Lista (filtro opcional de status) |
| `POST /api/compromissos` | Cria |
| `PUT /api/compromissos/{id}` | Atualiza |
| `DELETE /api/compromissos/{id}` | Exclui |
| `GET /api/compromissos/lembretes` | Devolve `atrasados` e `proximos`, conforme a antecedência de cada compromisso |

**Campos e limites.** Título até 150, tipo obrigatório até 50 (o front oferece Reunião, Prova, Degustação, Visita, Pagamento e Outro), local até 200, observações até 500 e antecedência do lembrete de 0 a 90 dias.

**Data e hora.** A API recebe `dataHora` sem fuso, entende como horário de Brasília (UTC-3) e guarda em UTC; devolve em UTC com `Z`. O front separa data e hora deslocando 3 horas, sem depender do fuso do navegador.

**Compromisso sem hora.** A API exige hora, então 23:59 é a convenção para "sem hora" (evita aparecer atrasado durante o dia). Um compromisso marcado de fato às 23:59 aparece como sem hora; uma coluna `DiaInteiro` resolveria isso no futuro.

**Conclusão.** O campo `status` vale `Pendente` ou `Concluido`. Não há rota só de conclusão: o front envia o compromisso inteiro com o novo status.

**Avisos.** Hoje o front monta os avisos do sino com a lista de compromissos e uma janela fixa de 7 dias. A rota `/lembretes`, que respeita a antecedência de cada compromisso, já existe na API e fica como evolução.

## Assinatura e plano

O plano Premium é simulado: assinar grava uma assinatura de 1 mês e uma cobrança, sem processar pagamento real. O checkout de verdade fica como trabalho futuro.

| Método e rota | Função |
| --- | --- |
| `GET /api/assinatura` | Situação do plano, limite e preço |
| `POST /api/assinatura/assinar` | Ativa o Premium; reativa uma assinatura cancelada ainda vigente sem nova cobrança; 409 se já está ativa |
| `POST /api/assinatura/cancelar` | Cancela, mantendo o acesso até o fim do período pago |

**Situações.** `Gratuito`, `PremiumAtivo`, `PremiumCancelado` (continua Premium até `dataFim`) e `PremiumVencido` (volta a ser gratuito). O campo `premiumVigente` resume se o Premium vale agora.

**Sem renovação automática.** Ao passar a `dataFim` o plano vira `PremiumVencido` e a pessoa precisa assinar de novo.

**Configuração.** O limite do plano gratuito (padrão 20 despesas) e o preço do Premium (padrão R$ 19,90) vêm da seção `Plano` do `appsettings`. Com Premium vigente, `limiteDespesas` volta `null`.

**Onde o plano é aplicado.** O limite de despesas é bloqueado pela API (409 em `POST /api/despesas`); o front só antecipa o aviso. Fornecedores, documentos e tarefas passam pela mesma regra (`PlanoRegras.PremiumAtivo`) e respondem 403 no plano gratuito.

## Resumo financeiro

`GET /api/dashboard/resumo` devolve os totais da tela inicial já calculados pela API (404 se o casamento ainda não foi cadastrado).

| Campo | Significado |
| --- | --- |
| `orcamentoTotal` | Orçamento do casamento |
| `comprometido` | Soma de todas as despesas |
| `pago` | Soma das parcelas pagas (ou o valor todo da despesa à vista paga) |
| `aPagar` | `comprometido` menos `pago` |
| `emPagamento` | O que falta pagar das despesas com status `EmPagamento` |
| `naoIniciado` | `aPagar` menos `emPagamento` |
| `saldo` | Orçamento menos comprometido |
| `percentual` | Comprometido sobre o orçamento, com 1 casa decimal |
| `alerta` | `Normal`, `Atencao` (a partir de 90%) ou `Estourado` (acima de 100%, ou orçamento zero com gastos) |
| `porCategoria` | `[{ categoriaId, nome, valor }]`, maior gasto primeiro, só categorias com gasto |

A regra dos 90% existe só na API. Em `Estourado`, o front mostra "Orçamento ultrapassado em R$ X", com X igual ao saldo negativo. O front agrupa as 3 maiores categorias mais "Outros" para o gráfico. As listas de próximas parcelas e próximos compromissos continuam vindo de `GET /parcelas` e `GET /compromissos`, cortadas no front; um parâmetro de limite nesses endpoints é melhoria futura.

## Fornecedores e documentos (Premium)

Todas as rotas desta seção exigem Premium vigente; no plano gratuito respondem 403. Um fornecedor de outro casal responde 404.

| Método e rota | Função |
| --- | --- |
| `GET /api/fornecedores` | Lista, em ordem alfabética |
| `POST /api/fornecedores` | Cadastra |
| `PUT /api/fornecedores/{id}` | Atualiza |
| `DELETE /api/fornecedores/{id}` | Exclui |
| `POST /api/fornecedores/{id}/contratar` | Contrata, descarta o concorrente e cria a despesa |
| `GET /api/fornecedores/{id}/documentos` | Lista os documentos (só metadados) |
| `POST /api/fornecedores/{id}/documentos` | Envia um arquivo (`multipart/form-data`: `arquivo` e `tipo`) |
| `GET /api/documentos/{id}/download` | Baixa o arquivo |
| `DELETE /api/documentos/{id}` | Exclui o documento |

### Fornecedores

O status do fornecedor é `Cotando`, `Contratado` ou `Descartado`. A categoria (`servico`) é texto livre, sem vínculo com a tabela de categorias: o front envia o nome da categoria. Limites: nome 100, categoria 60, contato 100, telefone 20, e-mail 120 (formato válido), observações 500, condições de pagamento 120, valor orçado de 0 a 999.999.999,99, e até 10 itens de até 100 caracteres em prós e em contras.

Excluir um fornecedor mantém as despesas ligadas a ele (o vínculo vira nulo) e apaga os documentos em cascata.

### Contratação

`POST /api/fornecedores/{id}/contratar` recebe `{ descartadoId, despesa }`, com `descartadoId` opcional (contratação direta, sem comparação). Numa única transação a API marca o escolhido como `Contratado`, o outro como `Descartado` e cria a despesa com as parcelas, ligada ao escolhido. Se a despesa for recusada, nada é gravado. A resposta traz `{ escolhido, descartado, despesa }`.

- 409 se o escolhido ou o descartado já estão contratados.
- 400 se o descartado é o próprio escolhido ou se as categorias são diferentes (comparação só entre fornecedores da mesma categoria, sem diferenciar maiúsculas).

### Documentos

Os arquivos ficam no banco, em coluna `bytea`, sem pasta nem volume extra.

- Aceita PDF, JPG, PNG e WebP, conferidos pelos primeiros bytes do arquivo; a extensão e o Content-Type enviados pelo navegador não valem.
- Até 10 MB por arquivo e até 10 documentos por fornecedor (o 11º responde 409).
- O tipo do documento é `Contrato`, `Orcamento` ou `Outro`.
- O nome original é só dado de exibição: sem pastas, sem caracteres de controle, até 150 caracteres.
- A listagem nunca carrega o conteúdo do arquivo; o download vai com `X-Content-Type-Options: nosniff`.
- Excluir o fornecedor, o casamento ou a conta apaga os documentos em cascata.

## Tarefas e checklist (Premium)

O checklist de tarefas é exclusivo do Premium: no plano gratuito todas as rotas respondem 403.

| Método e rota | Função |
| --- | --- |
| `GET /api/tarefas` | Lista as tarefas do casamento |
| `POST /api/tarefas` | Cria uma tarefa |
| `POST /api/tarefas/lote` | Cria várias de uma vez (checklist pronto), até 100 |
| `PUT /api/tarefas/{id}` | Atualiza |
| `PATCH /api/tarefas/{id}/conclusao` | Marca ou desmarca como concluída (`{ concluida }`) |
| `DELETE /api/tarefas/{id}` | Exclui |

**Campos.** Título até 120, `prazo` opcional (`yyyy-MM-dd`), `responsavel` opcional até 60 e `etapa` opcional até 40, que é o id da etapa do checklist pronto (vazio significa "Outras tarefas").

**Checklist pronto.** O conteúdo (8 etapas e 46 tarefas) e o cálculo dos prazos a partir da data do casamento ficam no front. A API só grava o lote, numa transação, ignorando o que já existe na mesma etapa com o mesmo título (sem diferenciar maiúsculas, também dentro do próprio lote) e devolvendo apenas as tarefas criadas. Prazos que já passaram entram sem prazo.

## Decisões de projeto

Cada decisão abaixo foi tomada ao integrar o front à API e afeta o contrato entre os dois.

| Decisão | Motivo |
| --- | --- |
| Toda despesa nasce com parcelas (à vista = 1 parcela) | O vencimento fica sempre na parcela; a despesa não precisa de data |
| `POST /despesas` grava despesa e parcelas numa transação | Nunca sobra despesa sem parcelas |
| "Atrasada" calculada no front | Depende da data de hoje; a API guarda só `APagar`, `EmPagamento` e `Paga` |
| Erros de senha e de plano nunca respondem 401 | O front trata 401 como sessão expirada e desloga; senha errada é 400 e plano é 403 |
| Excluir conta exige a senha e apaga tudo | Evita exclusão acidental; a ordem das exclusões respeita o `Restrict` de Categoria → Despesa |
| Preferências de avisos no banco, por usuário | O `localStorage` era compartilhado entre contas no mesmo navegador |
| Premium aplicado na API, não só no front | Esconder a tela não protege os dados |
| Contratação de fornecedor em uma chamada e uma transação | Nunca fica despesa criada com fornecedores sem atualizar, nem o contrário |
| Categoria de fornecedor em texto livre | Evita acoplar fornecedores à tabela de categorias; o front oferece a lista como sugestão |
| Conteúdo do checklist no front, API grava em lote | O conteúdo pode mudar sem migration; a API garante transação e ausência de duplicadas |
| Documentos no banco (`bytea`) | Sem volume extra, cascata ao excluir e backup único; ideal para a demonstração |
| Tipo do arquivo conferido pelo conteúdo | Extensão e Content-Type podem ser falsos |
| 23:59 significa "sem hora" | A API exige hora; evita compromisso atrasado durante o dia |
| Pagamento do Premium simulado | Fora do escopo do TCC; a assinatura e a cobrança são gravadas de verdade |
| Gateway YARP na frente da API | Um único ponto de entrada confere token e perfil antes de repassar |

## Publicação e infraestrutura

O sistema está publicado: três serviços Docker no Render, todos a partir do mesmo repositório do GitHub, e o banco PostgreSQL no Neon. Cada push no GitHub dispara um novo deploy automático.

| Serviço | Função | Endereço | Dockerfile |
| --- | --- | --- | --- |
| Gateway (`vowly`) | Entrada única: serve o front, valida o JWT e aplica as políticas de acesso | https://vowlyplanner.onrender.com | `api/Vowly/Vowly.Gateway/Dockerfile` |
| API (`vowly-api`) | Autenticação, regras de negócio e acesso ao banco via EF Core | https://vowly-0pdo.onrender.com | `api/Vowly/Vowly.Api/Dockerfile` |
| MCP (`vowly-mcp`) | Integração MCP com a API | https://vowly-mcp.onrender.com | `api/Vowly/Vowly.Mcp/Dockerfile` |

O nome do serviço no Render não muda o endereço público: o gateway se chama `vowly`, mas responde em `vowlyplanner.onrender.com`.

**Variáveis de ambiente** (os valores ficam só no Render, nunca no repositório):

| Serviço | Variáveis |
| --- | --- |
| API | `ConnectionStrings__DefaultConnection`, `Jwt__Key`, `Admin__Email`, `Admin__Senha`, `ASPNETCORE_FORWARDEDHEADERS_ENABLED`, `Email__Provedor`, `App__UrlSite` |
| Gateway | `Jwt__Key`, endereço do destino da API e do destino do MCP (`ReverseProxy__Clusters__api__...` e `ReverseProxy__Clusters__mcp__...`) |
| MCP | `Vowly__ApiUrl` |

A `Jwt__Key` precisa ser igual na API e no gateway, e `App__UrlSite` aponta para o endereço do gateway (usado no link de recuperação de senha). Com `Email__Provedor=Log`, os e-mails não são enviados: ficam no log.

**Banco.** O Neon fornece o PostgreSQL. A connection string precisa estar no formato chave e valor do Npgsql (`Host=...;Database=...;Username=...;Password=...;SSL Mode=Require`); o formato de URI `postgresql://` não é aceito.

**Limitações dos planos gratuitos.** O Render suspende serviços após 15 minutos sem requisições, e o primeiro acesso depois disso demora. O Neon tem limites de armazenamento, computação e transferência, e também suspende a computação por inatividade. Como os documentos de fornecedores ficam no banco, o armazenamento do Neon limita quantos arquivos cabem. Para a apresentação isso é suficiente.

**Ocorrências na publicação**

- Connection string em formato de URI causou erro no Npgsql; foi convertida para chave e valor.
- A senha do banco apareceu em log durante os testes e foi trocada; a nova senha foi atualizada no Render.
- O aviso "Failed to determine the https port for redirect" vem do `UseHttpsRedirection()` atrás do proxy do Render e não impede o funcionamento.

**Validado em produção:** carregamento do front pelo gateway, dashboard, sessão autenticada, login e logout, e cadastro, atualização e exclusão de despesa com persistência após recarregar a página.

## Limitações conhecidas e trabalhos futuros

O sistema cobre o fluxo completo de planejamento; estes pontos ficaram fora do escopo do TCC ou foram aceitos como limitação.

| Item | Situação | Observação |
| --- | --- | --- |
| Revogação do JWT ao trocar a senha | Limitação aceita | O token não tem estado; continua válido até `expiraEm` |
| Pagamento real do Premium | Futuro | Hoje a cobrança é simulada |
| Entrar com Google | Futuro | Desabilitado na tela de login |
| Páginas legais e LGPD | Futuro | Fora do escopo |
| Renovação automática da assinatura | Futuro | Ao vencer, a pessoa assina de novo |
| Compromisso de dia inteiro | Futuro | Hoje 23:59 representa "sem hora"; uma coluna `DiaInteiro` resolveria |
| Avisos via `/compromissos/lembretes` | Futuro | Hoje o front usa janela fixa de 7 dias |
| Tela de categorias | Futuro | A API já tem cadastro, renomeação e exclusão |
| Parâmetro de limite em parcelas e compromissos | Futuro | Hoje a tela inicial corta a lista no front |
| E-mail de recuperação em segundo plano | Futuro | A resposta fica um pouco mais lenta quando o e-mail existe |
| Arquivos acima do limite do servidor (413) | Limitação aceita | A resposta não vem em JSON; o front barra arquivos acima de 10 MB antes de enviar |
| Produção: `proxy.conf.json` | Pendência de implantação | Só existe no `ng serve`; em produção o front deve chamar o gateway por endereço configurado |
| Produção: IP real atrás do gateway | Pendência de implantação | Configurar `KnownProxies` para o limitador de tentativas |
