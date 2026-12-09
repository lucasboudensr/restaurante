# Validação em navegador real e documentos — 06/11/2026

Executado Edge headless real via DevTools, build de produção Angular, API Java atual empacotada com `mvnw.cmd package -DskipTests -q` e PostgreSQL exclusivo `restaurant_visual_1794007751605`. A opção de empacotamento não executa testes; as suítes completas foram executadas na rodada anterior. Nenhuma API foi simulada nesta validação. Usuários e dados sintéticos foram criados por API; o banco isolado foi preservado, sem alterar dados de desenvolvimento.

## Resultados

- Login pela interface como CAIXA.
- Pesagem de 500 g pela tela, a R$ 50,00/kg.
- Inclusão pela tela de uma Água com gás, R$ 7,50.
- Finalização pelo caixa: total R$ 32,50, dinheiro R$ 40,00 e troco R$ 7,50.
- Acionamento de Abrir PDF e Baixar DOCX; DOCX efetivamente salvo pelo navegador.
- Histórico exibindo a venda concluída.
- Login ADMIN e dashboard do período: R$ 32,50, um atendimento, 0,500 kg, ticket R$ 32,50, pagamento líquido R$ 32,50 e ranking com uma água.
- Período sem vendas exibindo mensagem apropriada.
- Zero exceções JavaScript observadas.

Capturas do caixa, histórico e dashboard inspecionadas; caixa e dashboard legíveis em viewport desktop. Valores usam ponto decimal, conforme formatação atual. Não houve alteração de código de produção nesta rodada.

## Documentos

O PDF da venda real foi aberto e renderizado pelo leitor do Edge. Inspeção visual confirmou uma página legível, sem cortes, acentos corretos, itens por peso/unitário, preços, total, pagamento, troco e identificação coerentes.

O DOCX foi baixado pela interface e também obtido pela API. A primeira tentativa ficou bloqueada pela configuração do Office. Na nova tentativa solicitada pelo usuário, foi possível inspecionar diretamente a janela do Microsoft Word em modo somente leitura, mesmo com o aviso de produto não licenciado. A captura `docx-word-real.png` confirma texto legível, acentos corretos, identificação da venda/comanda, 500 g de refeição, uma Água com gás, total R$ 32,50, dinheiro R$ 40,00 e troco R$ 7,50, além do aviso de documento não fiscal. Não foram observados cortes ou sobreposição no conteúdo exibido. A exportação automatizada para PDF não concluiu; a evidência válida é a renderização direta do DOCX no Word.

Evidências locais não versionadas: `.runtime/visual-20261106/` contém `resultado.json`, `caixa-concluido.png`, `historico.png`, `dashboard.png`, `comprovante.pdf`, `comprovante.docx`, download `comprovante-1.docx` e `comprovante-visual.png`. A captura `docx-word-visual.png` registra arquivo de conversão ausente, não renderização válida do DOCX.

Scripts locais: `.runtime/visual-validacao.mjs` e `.runtime/render-pdf.mjs`. Backend e Edge temporários foram encerrados pelo script. A inspeção visual do DOCX desta venda foi concluída na nova tentativa. Não foram testados hardware, impressão física, todas as resoluções nem documentos de múltiplas páginas.
