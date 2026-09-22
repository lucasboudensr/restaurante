// Smoke end-to-end via protocolo DevTools do Edge/Chrome, sem dependências adicionais.
// Requer navegador de teste em localhost:9223 e credenciais sintéticas nas variáveis REVISAO_*.
const fs = require('node:fs');
const assert = require('node:assert/strict');
const frontend = 'http://localhost:4200';
const backend = 'http://localhost:8080/api/v1';
const email = process.env.REVISAO_EMAIL;
const senha = process.env.REVISAO_PASSWORD;
if (!email || !senha) throw Error('Configure credenciais sintéticas em REVISAO_EMAIL e REVISAO_PASSWORD.');
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
 const tabs = await (await fetch('http://localhost:9223/json/list')).json();
 const tab = tabs.find(t => t.type === 'page');
 if (!tab) throw Error('Abra uma aba no navegador de teste.');
 const ws = new WebSocket(tab.webSocketDebuggerUrl);
 await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
 let nextId = 0; const pending = new Map(); const browserErrors = [];
 ws.onmessage = event => {
  const m = JSON.parse(event.data);
  if (m.method === 'Runtime.exceptionThrown') browserErrors.push(m.params.exceptionDetails.text);
  if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); clearTimeout(p.timer); m.error ? p.reject(Error('Comando DevTools falhou')) : p.resolve(m.result); }
 };
 const command = (method, params = {}) => new Promise((resolve, reject) => {
  const id = ++nextId; const timer = setTimeout(() => { pending.delete(id); reject(Error('Tempo excedido: ' + method)); }, 15000);
  pending.set(id, { resolve, reject, timer }); ws.send(JSON.stringify({ id, method, params }));
 });
 const evaluate = async expression => {
  const r = await command('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw Error('Falha ao interagir com a tela.'); return r.result.value;
 };
 const until = async (expression, label) => {
  for (let i = 0; i < 100; i++) { if (await evaluate(expression)) return; await sleep(150); }
  throw Error('Tela não chegou ao estado esperado: ' + label);
 };
 const navigate = async path => { await command('Page.navigate', { url: frontend + path }); };
 const fill = async (selector, value) => evaluate(`(() => { const e = document.querySelector(${JSON.stringify(selector)}); e.value = ${JSON.stringify(value)}; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); })()`);
 const clickText = async text => evaluate(`(() => { const b = [...document.querySelectorAll('button')].find(e => e.textContent.trim() === ${JSON.stringify(text)}); if (!b || b.disabled) throw Error('Botão indisponível'); b.click(); })()`);
 let token;
 const api = async (path, method = 'GET', body, expected = 200) => {
  const response = await fetch(backend + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
  assert.equal(response.status, expected, method + ' ' + path); return response.status === 204 ? null : response.json();
 };
 try {
  await command('Runtime.enable'); await command('Page.enable');
  await navigate('/login'); await until("!!document.querySelector('#email')", 'login');
  await fill('#email', email); await fill('#senha', senha); await clickText('Entrar');
  await until("location.pathname === '/dashboard'", 'dashboard após login');
  token = (await api('/auth/login', 'POST', { email, senha })).token;
  await navigate('/admin/produtos/novo'); await until("document.querySelectorAll('#categoriaId option').length > 1", 'categorias');
  await fill('#codigoBarras', 'revisao-browser'); await fill('#nome', 'Produto de verificação'); await fill('#preco', '1290');
  await evaluate("(() => { const s = document.querySelector('#categoriaId'); s.selectedIndex = 1; s.dispatchEvent(new Event('change', { bubbles: true })); document.querySelector('form').requestSubmit(); })()");
  await until("location.pathname === '/admin/produtos' && document.body.textContent.includes('12,90')", 'produto e moeda pt-BR');
  const produto = (await api('/produtos?filtro=revisao-browser')).content[0]; assert.equal(produto.preco, 12.9);
  await navigate('/admin/estoque'); await until("document.body.textContent.includes('Produto de verificação')", 'posição de estoque');
  await clickText('Detalhes / extrato'); await until("!!document.querySelector('[formcontrolname=valor]') && !document.body.textContent.includes('Processando')", 'detalhes');
  await fill('[formcontrolname=valor]', 5); await clickText('Salvar mínimo');
  await until("document.body.textContent.includes('Estoque mínimo atualizado.') && !document.body.textContent.includes('Processando')", 'mínimo');
  assert.ok(await evaluate("!!document.querySelector('tr.baixo')"));
  await fill('[formcontrolname=quantidade]', 10); await clickText('Registrar movimentação');
  await until("document.body.textContent.includes('Movimentação registrada.') && !document.body.textContent.includes('Processando')", 'entrada');
  assert.equal((await api('/estoque?filtro=revisao-browser')).content[0].saldo, 10);
  await clickText('Detalhes / extrato'); await until("!!document.querySelector('[formcontrolname=tipo]') && !document.body.textContent.includes('Processando')", 'nova saída');
  await fill('[formcontrolname=tipo]', 'SAIDA'); await fill('[formcontrolname=quantidade]', 11); await clickText('Registrar movimentação');
  await until("document.body.textContent.includes('Saldo insuficiente')", 'saída recusada na tela');
  await api('/estoque/' + produto.id + '/movimentacoes', 'POST', { chave: crypto.randomUUID(), tipo: 'SAIDA', quantidade: 11, justificativa: '' }, 409);
  await api('/estoque/' + produto.id + '/movimentacoes', 'POST', { chave: crypto.randomUUID(), tipo: 'ENTRADA', quantidade: 1.9, justificativa: '' }, 400);
  assert.equal((await api('/estoque?filtro=revisao-browser')).content[0].saldo, 10);
  await fill('[formcontrolname=quantidade]', 3); await clickText('Registrar movimentação');
  await until("document.body.textContent.includes('Movimentação registrada.') && !document.body.textContent.includes('Processando')", 'saída válida');
  await clickText('Detalhes / extrato'); await until("!!document.querySelector('[formcontrolname=tipo]') && !document.body.textContent.includes('Processando')", 'ajuste');
  await fill('[formcontrolname=tipo]', 'AJUSTE_SAIDA'); await fill('[formcontrolname=quantidade]', 3); await fill('[formcontrolname=justificativa]', 'Conferência física');
  await clickText('Registrar movimentação'); await until("document.body.textContent.includes('Movimentação registrada.') && !document.body.textContent.includes('Processando')", 'ajuste confirmado');
  const posicao = (await api('/estoque?filtro=revisao-browser')).content[0]; assert.equal(posicao.saldo, 4); assert.equal(posicao.baixoEstoque, true);
  const extrato = await api('/estoque/' + produto.id + '/extrato'); assert.equal(extrato.content.length, 3); assert.ok(extrato.content.every(m => m.responsavel));
  await clickText('Detalhes / extrato'); await until("document.body.textContent.includes('Conferência física')", 'extrato na tela');
  const imagem = await command('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
  fs.writeFileSync('.runtime/revisao-estoque.png', Buffer.from(imagem.data, 'base64'));
  await navigate('/admin/parametros'); await until("!!document.querySelector('input')", 'parâmetros');
  await navigate('/admin/usuarios'); await until("!!document.querySelector('table')", 'usuários');
  const novo = await api('/usuarios', 'POST', { nome: 'Operador de verificação', email: 'operador.revisao@example.invalid', senha, perfis: ['ROLE_CAIXA'] }, 201);
  const alterado = await api('/usuarios/' + novo.id, 'PUT', { nome: novo.nome, email: novo.email, perfis: ['ROLE_CAIXA'], versao: novo.versao });
  await api('/usuarios/' + novo.id + '/ativo', 'PATCH', { ativo: false, versao: alterado.versao });
  await api('/usuarios/' + novo.id, 'PUT', { nome: 'Edição obsoleta', email: novo.email, perfis: ['ROLE_CAIXA'], versao: novo.versao }, 409);
  await api('/usuarios/' + novo.id + '/ativo', 'PATCH', { ativo: true });
  const caixa = (await api('/auth/login', 'POST', { email: novo.email, senha })).token;
  const admin = token; token = caixa; await api('/estoque', 'GET', undefined, 403); token = admin;
  await api('/usuarios/' + novo.id, 'DELETE', undefined, 204);
  assert.equal(browserErrors.length, 0, 'Exceções JavaScript não tratadas no navegador');
  console.log('Smoke aprovado: login, produtos/moeda, mínimo, entrada, saída, ajuste, extrato, usuários, parâmetros, perfil, versão e validação numérica.');
 } finally { ws.close(); }
})().catch(error => { console.error('Smoke reprovado: ' + error.message); process.exitCode = 1; });
