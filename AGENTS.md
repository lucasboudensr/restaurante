# AGENTS.md

## Sobre este documento
Este arquivo define as diretrizes obrigatórias para qualquer agente, desenvolvedor ou ferramenta automatizada (incluindo assistentes de IA) que interaja com o código-fonte deste projeto (Sistema de Gestão para Restaurante Self-Service — Java/Spring Boot, PostgreSQL e Angular). Todas as contribuições devem seguir estas regras sem exceção. O repositório ainda está em estágio inicial: diferencie sempre funcionalidades existentes de arquitetura planejada e não apresente itens do roadmap como implementados.

---

## 1. Condições Gerais de Desenvolvimento

- A stack atualmente fixada pelos manifests é **Java 25**, **Spring Boot 4.1**, **PostgreSQL 16**, **Angular 22**, **TypeScript 6.0**, Maven Wrapper e npm. Atualizações de versão ou introdução de frameworks, linguagens, bancos ou gerenciadores alternativos exigem aprovação explícita.
- Toda alteração de schema do banco de dados deve ser feita exclusivamente via **migrations Flyway** (`db/migration`). É proibido alterar tabelas manualmente ou usar `ddl-auto: update/create`.
- O backend deve manter a separação em camadas: `controller`, `service`, `repository`, `entity`, `dto`, `config`, `exception`.
- O frontend deve manter a separação modular: `core`, `shared`, `features`, `layouts`.
- Valores monetários devem sempre ser tratados com `BigDecimal` (backend) e `NUMERIC` (banco), nunca `float`/`double`.
- Pesos de refeição devem ser tratados em gramas (inteiros), evitando ambiguidade de unidade.
- Toda nova funcionalidade deve corresponder a uma história de usuário e critério de aceite já definidos no planejamento de sprints. Não implemente funcionalidades fora do escopo combinado sem sinalizar explicitamente a mudança.
- Commits e Pull Requests devem ser pequenos, objetivos e descrever exatamente o que foi alterado. Não agrupe mudanças não relacionadas no mesmo commit.
- Nomes de classes, variáveis, endpoints e tabelas devem seguir os padrões já estabelecidos no restante do código (não introduza convenções novas isoladamente).
- O pacote-base do backend é `com.restaurant.management`; a API usa o prefixo `/api/v1`; migrations ficam em `backend/src/main/resources/db/migration` e configurações de ambiente do Angular em `frontend/src/environments`.
- Controllers devem cuidar de HTTP e validação de entrada, services das regras de negócio e transações, e repositories da persistência. Não exponha entidades JPA diretamente como contratos públicos; use DTOs.
- Datas e horas devem usar tipos de `java.time`, com fuso e semântica definidos. Não dependa implicitamente do relógio ou fuso da máquina em regras de negócio.
- Não altere nem versione artefatos gerados, como `target`, `dist`, `node_modules` e relatórios de cobertura.

---

## 2. Condições de Testes

- **Nunca modifique, remova ou reescreva testes já existentes**, mesmo que pareçam desatualizados, redundantes ou estejam falhando por causa de uma nova alteração. Se um teste antigo quebrar, ajuste o código novo para respeitar o comportamento validado pelo teste — não o contrário.
- Caso haja uma real necessidade de alterar um teste antigo (ex: requisito de negócio mudou oficialmente), isso deve ser explicitamente sinalizado e justificado à parte, nunca feito silenciosamente junto de outra tarefa.
- Toda nova funcionalidade deve ser acompanhada de novos testes automatizados (unitários e/ou de integração), sem excluir a cobertura já existente.
- Testes de regras de negócio críticas (cálculo de peso x preço/kg, cálculo de troco, baixa de estoque, controle de concorrência) são prioritários e não podem ser suprimidos.
- Antes de finalizar qualquer alteração, rode toda a suíte de testes existente e garanta que 100% dos testes antigos continuem passando.
- Não é permitido comentar, pular (`@Disabled`/`skip`) ou reduzir asserts de testes existentes para "fazer a build passar".
- Testes devem ser determinísticos: evite dependência de data/hora do sistema sem mocks, ordenação não garantida de listas, ou dados de seed que possam mudar entre execuções.
- Não declare build ou teste como aprovado sem executá-lo. Ao concluir uma tarefa, informe os comandos executados, seus resultados e qualquer impedimento.
- O teste de contexto do backend depende de PostgreSQL acessível e das migrations válidas. Nunca aponte testes para banco compartilhado ou de produção.
- O frontend usa o runner **Vitest** pelo alvo `test` do `angular.json`. O script `npm test` executa cobertura e aplica os limites globais configurados; `npm run test:watch` é reservado ao desenvolvimento interativo. Os schematics devem continuar gerando testes, e toda nova lógica deve receber cobertura proporcional ao risco.

---

## 3. Condições de Segurança

- O endpoint `/api/v1/health` é público e deve retornar somente estado mínimo, sem versões ou detalhes de infraestrutura. As demais rotas são negadas/protegidas por padrão no `SecurityFilterChain`.
- A autenticação usa JWT bearer assinado, com emissão, expiração e validação no backend. Preserve a chave fora do repositório por meio de `JWT_SECRET` e não desabilite a proteção padrão apenas para facilitar o desenvolvimento.
- O controle de acesso por perfil (`ROLE_ADMIN`, `ROLE_GERENTE`, `ROLE_CAIXA`, `ROLE_BALANCA`) deve ser respeitado em todas as camadas: backend (`@PreAuthorize`/`SecurityFilterChain`) e frontend (guards de rota). Nunca implemente uma tela ou endpoint sensível sem a devida restrição de perfil.
- Senhas devem ser sempre armazenadas com hash **BCrypt**. É proibido logar, exibir ou persistir senha em texto puro em qualquer camada (banco, logs, resposta de API).
- Segredos, chaves JWT, credenciais de banco e tokens nunca devem ser commitados no repositório. Utilize variáveis de ambiente ou arquivos `.env`/`application-local.yml` ignorados pelo `.gitignore`.
- Toda entrada de usuário (formulários, parâmetros de API) deve ser validada tanto no frontend quanto no backend (Bean Validation / Jakarta Validation), nunca confiando apenas na validação do cliente.
- Operações financeiras e de estoque (fechamento de caixa, baixa de estoque, pesagem) devem ser transacionais (`@Transactional`) e protegidas contra condições de corrida (bloqueio otimista/pessimista), evitando inconsistência de dados em uso concorrente.
- Nunca exponha stack traces, mensagens de exceção internas ou detalhes de infraestrutura nas respostas de erro da API — utilize um `@ControllerAdvice` centralizado com mensagens padronizadas.
- Qualquer geração de documento (PDF/DOC) ou relatório deve ser acessível apenas a usuários autenticados com o perfil apropriado, respeitando o vínculo com a venda/comanda correspondente.
- Os perfis cadastrados pelas migrations são `ROLE_ADMIN`, `ROLE_GERENTE`, `ROLE_CAIXA` e `ROLE_BALANCA`. A autorização deve ser garantida pelo backend; guards do Angular são apenas uma camada complementar.
- Os valores padrão do PostgreSQL no `application.yml` e no `docker-compose.yml` servem exclusivamente ao desenvolvimento local. Homologação e produção devem receber credenciais fortes por mecanismos externos ao repositório.
- Não registre cabeçalhos `Authorization`, cookies, senhas, dados de pagamento, endereço, telefone ou outros dados pessoais. Quando um identificador for indispensável ao diagnóstico, aplique mascaramento.
- Configure CORS por ambiente e com origens explícitas. Não use origem curinga com credenciais. Preserve CSRF quando houver autenticação por cookie/sessão; qualquer mudança deve corresponder ao modelo de autenticação e possuir justificativa e testes.
- Em informações sobre alergênicos e restrições alimentares, nunca deduza segurança pela ausência de cadastro. Exija dados confiáveis e confirmação explícita; em caso de dúvida, encaminhe para atendimento humano.

---

## 4. Banco de Dados e Integridade

- Não edite migrations que possam ter sido aplicadas em outro ambiente; crie uma nova migration incremental.
- Preserve `spring.jpa.hibernate.ddl-auto: validate`. Não use `update`, `create` ou `create-drop` fora de testes isolados.
- Represente invariantes críticas também no PostgreSQL por meio de `NOT NULL`, unicidade, chaves estrangeiras, checks e índices adequados. Validação somente na aplicação não garante integridade concorrente.
- Antes de migrations destrutivas, renomeações ou mudanças de tipo, avalie compatibilidade, preservação dos dados e rollback. Risco de perda de dados exige autorização explícita e plano de recuperação.
- Seeds devem ser mínimos e determinísticos, sem credenciais reais ou dados pessoais.
- Operações repetíveis de cobrança, estoque e fechamento devem usar chave de idempotência e/ou restrição única, conforme o fluxo, para impedir efeitos duplicados.

---

## 5. Comandos de Validação

Execute apenas as verificações aplicáveis à mudança. No Windows/PowerShell, a partir da raiz:

```powershell
docker compose up -d postgres postgres-test
Set-Location backend
.\mvnw.cmd test
Set-Location ..\frontend
npm ci
npm test -- --watch=false
npm run build
```

Em Linux/macOS, use `./mvnw test`. `npm ci` deve respeitar o `package-lock.json`; não atualize dependências incidentalmente. Para mudanças somente de documentação, é aceitável não iniciar a aplicação, desde que isso seja informado.

---

## 6. Operação Segura de Agentes e Automações

- Consulte `git status` antes de editar e preserve mudanças do usuário que não pertençam à tarefa.
- Faça a menor alteração capaz de atender ao pedido. Não execute upgrades, refatorações ou formatação global sem necessidade.
- Não descarte alterações, remova volumes, apague dados ou execute outros comandos destrutivos sem solicitação explícita e confirmação do alvo exato.
- Não faça commit, push, criação de PR, deploy ou comunicação externa sem pedido explícito.
- Leia somente os dados necessários e nunca copie segredos para respostas, patches, logs, fixtures ou mensagens de commit.
- Ao concluir, resuma arquivos alterados, decisões relevantes, verificações executadas e riscos pendentes.

---

## 7. Checklist Obrigatório Antes de Finalizar uma Alteração

- [ ] O código segue a arquitetura e convenções já estabelecidas no projeto.
- [ ] Nenhum teste antigo foi alterado, removido ou desabilitado.
- [ ] Toda a suíte de testes (antiga + nova) passa com sucesso.
- [ ] Novas regras de negócio possuem testes cobrindo os cenários de sucesso e falha.
- [ ] Nenhuma credencial, chave ou segredo foi exposto no código ou no versionamento.
- [ ] Controle de acesso por perfil foi validado no backend e no frontend.
- [ ] Alterações de banco de dados foram feitas via migration versionada.
- [ ] A funcionalidade entregue corresponde exatamente ao critério de aceite da história de usuário correspondente.
- [ ] O estado atual foi distinguido de funcionalidades planejadas.
- [ ] Dinheiro, peso, datas, transações, concorrência e idempotência foram tratados quando aplicáveis.
- [ ] Nenhum arquivo gerado ou mudança alheia à tarefa foi incluído.
