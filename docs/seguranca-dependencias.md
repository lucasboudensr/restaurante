> Registro histórico: resultados e limitações abaixo pertencem à execução descrita. Para o estado atual, consulte a [auditoria consolidada das sprints](auditoria-sprints-2026-11-06.md). Auditorias de dependências antigas não atestam segurança atual.

# Segurança das dependências npm

## Atualização de 08/12/2026

Correção autorizada pelo responsável do projeto. `npm audit` passou de 4 vulnerabilidades (1 crítica, 2 altas e 1 moderada) para **zero**, incluindo dependências de desenvolvimento.

| Conjunto | Antes | Depois |
| --- | --- | --- |
| Angular da aplicação e compiler-cli | 21.2.26 | 22.3.2 |
| Angular CLI e build | 21.2.29 | 22.3.0 |
| TypeScript | 5.9.3 | 6.0.3 |

`npm audit fix` resolveu `cross-spawn`, `glob` e `minimatch`. O `tar` só está livre dos alertas a partir da 8.0.2, incompatível com o `pacote` usado pelo CLI 21; forçá-lo por `overrides` quebrou a extração de pacotes. O CLI 22 não depende de `pacote` nem de `tar`.

### Impacto verificado

- **Código:** 26 componentes declaram `ChangeDetectionStrategy.Eager`, porque o padrão do Angular 22 passou a ser OnPush, e o `HttpClient` usa `withXhr()`, porque o padrão passou a ser Fetch. São as opções da migração oficial para manter o comportamento anterior. A reformatação automática foi descartada.
- **Testes:** 314 aprovados em 57 arquivos, sem alterar nenhum; build aprovado. Cobertura: statements 93,24%, branches 92,78%, functions 88,73%, lines 96,84%.
- **Instalação:** `npm ci` aprovado com npm 11.6.2 (versão do CI) e 11.17.0; `npm ls --all` sem erros.
- **Ambiente:** exige Node.js 22.22.3+, 24.15+ ou 26+. O CI usa a versão 22 mais recente; o workflow remoto não foi executado.
- **Scripts:** `app.ps1 start` e `stop` e `scripts/smoke-browser.cjs` aprovados.
- **Navegador:** no Edge, com API e banco temporário, foram abertas as telas de ADMIN e testados os bloqueios por perfil, pesagem, item unitário, pagamento com Pix e dinheiro, F9, troco, PDF, DOCX, histórico, cancelamento, liberação, dashboard e largura de celular em três telas. Nenhuma exceção JavaScript.
- **Aviso restante:** nos testes, o Vite informa que o formato de `vitest.config.ts` precisará mudar em uma versão futura. Não afeta a execução atual.

## Correção de 18/10/2026

Registro histórico: o resultado de zero vulnerabilidades abaixo corresponde à auditoria de 18/10/2026. Posteriormente, o `npm ci` da Sprint 7 em 27/10/2026 reportou 10 vulnerabilidades (5 moderadas e 5 altas). A revisão funcional posterior não executou nova auditoria nem alterou dependências; portanto, este documento não atesta ausência atual de vulnerabilidades. Veja [a entrega da Sprint 7](sprint-7-itens-extrato.md) e a [validação funcional posterior](validacao-fluxos-2026-10-27.md).

A solicitação explícita para resolver as vulnerabilidades autorizou as atualizações de versão previstas na seção 1 do AGENTS.md.

A auditoria inicial identificou 14 vulnerabilidades: 3 moderadas, 8 altas e 3 críticas. Após a atualização do manifesto, do lockfile e a instalação com `npm ci`, `npm audit --json` retornou **zero vulnerabilidades**, incluindo dependências de desenvolvimento.

| Conjunto | Versão anterior instalada | Versão corrigida |
| --- | --- | --- |
| Angular da aplicação e compiler-cli | 21.2.22 | 21.2.25 |
| Angular CLI/build e schematics | 21.2.22 | 21.2.27 |
| @modelcontextprotocol/sdk | 1.30.0 | 1.31.0 |
| brace-expansion | 5.0.9 | 5.0.12 |
| fast-uri | 3.1.6 | 3.1.8 |
| hono | 4.13.5 | 4.13.13 |
| http-cache-semantics | 4.2.0 | 4.3.0 |
| ip-address | 10.5.0 | 10.7.4 |
| piscina | 5.2.0 | 5.3.2 |
| proxy-addr | 2.0.7 | 2.0.8 |
| qs | 6.15.3 | 6.16.1 |
| source-map-js | 1.2.1 | 1.2.2 |
| undici | 7.29.0 / 6.28.0 | 7.29.1 / 6.29.1 |

O lockfile também inclui a atualização de zod exigida pela resolução das transitivas. As demais dependências diretas mantêm suas versões instaladas. Angular permanece na série 21 e TypeScript na série 5.9. Não foram usados `--force`, `--legacy-peer-deps` ou overrides para ignorar incompatibilidades.

O conflito de resolução com o conjunto Angular antigo foi resolvido em diretório temporário, preservando as demais versões do lockfile. O npm gerou e auditou o lockfile corrigido antes de sua instalação no projeto.

`npm ls --all` confirmou a árvore instalada sem conflitos. O resultado zero corresponde às vulnerabilidades conhecidas reportadas pelo npm nesta execução; não é uma auditoria de todas as dependências de outros ecossistemas.

Validação executada após as atualizações:

- `npm ci`: instalação pelo lockfile concluída; zero vulnerabilidades.
- `npm audit --json`: zero vulnerabilidades, sem omitir dependências de desenvolvimento.
- `npm ls --all`: árvore de dependências válida.
- `npm test -- --watch=false`: 185 testes aprovados; cobertura global de linhas de 96,17%.
- `npm run build`: build de produção aprovado.
- `backend`: `.\mvnw.cmd test`: 199 testes aprovados, sem falhas, erros ou testes ignorados.

Nenhum teste existente foi alterado. Não houve alteração de código funcional ou migrations nesta correção.
