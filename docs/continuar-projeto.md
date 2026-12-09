# Continuar o projeto em outra máquina

Este guia prepara um ambiente local a partir do repositório. O banco local é
criado pelo Docker Compose; não use bancos compartilhados ou de produção para
desenvolvimento ou testes.

## Requisitos

- Git
- Java 25
- Node.js 22 (22.22.3 ou superior) ou 24 (24.15 ou superior) e npm 11.6.2
- Docker Desktop com Docker Compose
- PowerShell 5.1 ou superior para `app.ps1`

Confirme as versões instaladas:

```powershell
java -version
node --version
npm.cmd --version
docker compose version
```

## Obter o código e configurar o ambiente

Clone o repositório e entre na pasta:

```powershell
git clone https://github.com/CAMPUSCEUB/ToqueEspecial.git
Set-Location ToqueEspecial
```

Antes de começar uma tarefa, atualize a branch principal e crie uma branch de
trabalho própria:

```powershell
git switch main
git pull
git switch -c feat/minha-alteracao
```

Crie o arquivo local de configuração a partir do modelo:

```powershell
Copy-Item .env.example .env
```

Gere uma chave JWT local e exclusiva, substitua o valor de `JWT_SECRET` em
`.env` e nunca compartilhe nem versione o arquivo `.env`:

```powershell
$bytes = New-Object byte[] 32
[Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
[Convert]::ToBase64String($bytes)
```

Para criar a primeira conta administrativa em um banco novo, configure
temporariamente `ADMIN_BOOTSTRAP_ENABLED=true`, um e-mail e uma senha forte em
`.env`. Inicie o backend para provisioná-la e depois retorne
`ADMIN_BOOTSTRAP_ENABLED=false`. O modelo de ambiente contém valores fictícios,
não credenciais para reutilizar.

## Instalar e iniciar

Restaure o frontend e inicie os bancos locais:

```powershell
Set-Location frontend
npm ci
Set-Location ..
docker compose up -d --wait postgres postgres-test
```

Para iniciar a aplicação pela raiz, com backend e frontend em segundo plano:

```powershell
.\app.ps1 start
```

Abra `http://localhost:4200`. O backend fica em `http://localhost:8080`; o
health check público é `http://localhost:8080/api/v1/health`. Para encerrar a
aplicação iniciada pelo script:

```powershell
.\app.ps1 stop
```

O script para os containers sem remover volumes ou dados. Se preferir executar
os serviços em terminais separados, use:

```powershell
Set-Location backend
.\mvnw.cmd spring-boot:run
```

```powershell
Set-Location frontend
npm.cmd start
```

## Validar alterações

Execute o backend contra o PostgreSQL isolado de testes (porta 5434 no Compose):

```powershell
Set-Location backend
.\mvnw.cmd test
```

Execute os testes e o build do frontend:

```powershell
Set-Location frontend
npm test -- --watch=false
npm run build
```

O workflow do GitHub Actions executa os testes do backend e do frontend e o
build em cada pull request para `main` e em cada atualização de `main`. Ele
usa um PostgreSQL efêmero exclusivo do job; não requer segredos do projeto.

## Portas e dados

O ambiente local usa as portas 4200 (frontend), 8080 (backend), 5433
(PostgreSQL de desenvolvimento) e 5434 (PostgreSQL de testes). Se uma porta
estiver ocupada, encerre apenas o processo que você iniciou ou ajuste a
configuração local após verificar o conflito. Não remova volumes do Docker
para resolver conflitos: eles guardam os dados locais.

Consulte o [README principal](../README.md) para o estado funcional atual e os
documentos de cada sprint em `docs/` para regras, contratos e evidências de
validação. Funcionalidades descritas como planejadas ou fora do escopo não
devem ser tratadas como implementadas.

## Entrega disponível

Até a Sprint 9, incluindo US09/US10. Estado mais recente: [revisão de 08/12/2026](revisao-geral-2026-12-08.md). Consulte a [matriz de implementação e evidências](auditoria-sprints-2026-11-06.md) antes de retomar trabalho: fechamento, histórico, comprovantes e dashboard já existem. Verificações locais do navegador e capturas em `.runtime` são ignoradas e não acompanham um clone; os resultados e limites estão documentados.
