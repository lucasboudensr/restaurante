import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { of, Subject, throwError } from 'rxjs';
import { EstoqueComponent } from './estoque.component';
import { EstoqueService } from '../../core/services/estoque.service';
import { Movimentacao, PaginaEstoque, PosicaoEstoque } from '../../core/models/estoque.model';

describe('EstoqueComponent', () => {
 const produto: PosicaoEstoque = { produtoId: 7, nome: 'Suco', codigoBarras: '123', ativo: true, saldo: 4, estoqueMinimo: 5, baixoEstoque: true };
 const pagina: PaginaEstoque = { content: [produto], number: 0, size: 20, totalElements: 1, totalPages: 1 };
 const movimento: Movimentacao = { id: 1, produtoId: 7, chave: 'chave', tipo: 'ENTRADA', quantidade: 4, justificativa: 'Entrega', data: '2026-09-01T12:00:00Z', saldoAnterior: 0, saldoPosterior: 4, usuarioId: 1, responsavel: 'Operador' };
 const api = { listar: vi.fn(), extrato: vi.fn(), movimentar: vi.fn(), minimo: vi.fn() };
 let fixture: ComponentFixture<EstoqueComponent>; let c: EstoqueComponent;
 beforeEach(async () => {
  vi.resetAllMocks();
  api.listar.mockReturnValue(of(pagina));
  api.extrato.mockReturnValue(of({ ...pagina, content: [movimento] }));
  api.movimentar.mockReturnValue(of(movimento)); api.minimo.mockReturnValue(of({ ...produto, estoqueMinimo: 2, baixoEstoque: false }));
  await TestBed.configureTestingModule({ imports: [EstoqueComponent], providers: [{ provide: EstoqueService, useValue: api }] }).compileComponents();
 });
 function criar() { fixture = TestBed.createComponent(EstoqueComponent); c = fixture.componentInstance; fixture.detectChanges(); }
 it('destaca estoque baixo e exibe extrato com responsável e saldos', () => {
  criar(); expect(fixture.nativeElement.querySelector('tr.baixo').textContent).toContain('Estoque baixo');
  c.selecionar(produto); fixture.detectChanges();
  expect(fixture.nativeElement.textContent).toContain('Operador'); expect(fixture.nativeElement.textContent).toContain('Entrega');
  expect(fixture.nativeElement.textContent).toContain('Saldo anterior');
  c.extrato(1); expect(api.extrato).toHaveBeenLastCalledWith(7, 1);
 });
 it('aplica filtros e paginação e permite tentar novamente após erro', () => {
  api.listar.mockReturnValueOnce(throwError(() => new Error('falha'))); criar(); expect(c.erro()).toContain('Não foi possível');
  c.filtros.setValue({ filtro: ' suco ', baixo: true, ativo: 'true' }); c.carregar(1);
  expect(api.listar).toHaveBeenLastCalledWith('suco', true, 'true', 1);
  c.filtros.controls.filtro.setValue('x'.repeat(151)); c.carregar(); expect(api.listar).toHaveBeenCalledTimes(2);
 });
 it.each(['ENTRADA', 'SAIDA', 'AJUSTE_ENTRADA', 'AJUSTE_SAIDA'] as const)('confirma %s e recarrega posição', tipo => {
  criar(); c.selecionar(produto); c.movimento.setValue({ tipo, quantidade: 2, justificativa: ' Conferido ' }); c.registrar();
  expect(api.movimentar).toHaveBeenCalledWith(7, expect.objectContaining({ tipo, quantidade: 2, justificativa: 'Conferido', chave: expect.any(String) }));
  expect(api.listar).toHaveBeenCalledTimes(2); expect(c.selecionado()).toBeNull(); expect(c.sucesso()).toContain('registrada');
 });
 it('recusa quantidade fracionária, zero, saída excessiva e ajuste sem justificativa', () => {
  criar(); c.selecionar(produto);
  for (const quantidade of [0, -1, 1.5, 2147483648]) { c.movimento.controls.quantidade.setValue(quantidade); c.registrar(); }
  c.movimento.patchValue({ quantidade: 5, tipo: 'SAIDA' }); c.registrar(); expect(c.erro()).toContain('Saldo insuficiente');
  c.movimento.patchValue({ quantidade: 1, tipo: 'AJUSTE_ENTRADA', justificativa: ' ' }); c.registrar(); expect(c.erro()).toContain('justificativa');
  expect(api.movimentar).not.toHaveBeenCalled();
 });
 it('mantém chave na repetição após erro de rede e muda chave quando conteúdo muda', () => {
  api.movimentar.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 0 })));
  criar(); c.selecionar(produto); c.registrar(); c.registrar();
  expect(api.movimentar.mock.calls[0][1].chave).toBe(api.movimentar.mock.calls[1][1].chave);
  c.movimento.controls.quantidade.setValue(2); c.registrar();
  expect(api.movimentar.mock.calls[2][1].chave).not.toBe(api.movimentar.mock.calls[0][1].chave);
 });
 it('mostra mensagem de saldo insuficiente devolvida pelo backend', () => {
  api.movimentar.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 409, error: { mensagem: 'Saldo insuficiente para esta saída.' } })));
  criar(); c.selecionar(produto); c.registrar(); expect(c.erro()).toContain('Saldo insuficiente'); expect(api.listar).toHaveBeenCalledTimes(1);
 });
 it('atualiza mínimo e valida valores inválidos', () => {
  criar(); c.salvarMinimo(); c.selecionar(produto);
  c.minimo.controls.valor.setValue(-1); c.salvarMinimo(); expect(api.minimo).not.toHaveBeenCalled();
  c.minimo.controls.valor.setValue(2); c.salvarMinimo(); expect(api.minimo).toHaveBeenCalledWith(7, 2);
  expect(c.selecionado()?.estoqueMinimo).toBe(2); expect(api.listar).toHaveBeenCalledTimes(2);
  api.minimo.mockReturnValue(throwError(() => new Error('falha'))); c.salvarMinimo(); expect(c.erro()).toContain('Não foi possível');
 });
 it('impede alteração de inativos e ações concorrentes enquanto aguarda resposta', () => {
  criar(); c.registrar(); c.extrato(); c.selecionar({ ...produto, ativo: false }); c.registrar(); c.salvarMinimo();
  expect(api.movimentar).not.toHaveBeenCalled(); expect(api.minimo).not.toHaveBeenCalled();
  c.selecionar(produto); const pendente = new Subject<Movimentacao>(); api.movimentar.mockReturnValue(pendente);
  c.registrar(); c.registrar(); c.carregar(); c.selecionar(produto); c.extrato(); c.salvarMinimo();
  expect(api.movimentar).toHaveBeenCalledTimes(1); expect(c.ocupado()).toBe(true); pendente.next(movimento);
 });
 it('preserva bloqueio durante recarga após confirmar movimento e mostra extrato vazio', () => {
  criar(); api.extrato.mockReturnValue(of({ ...pagina, content: [] })); c.selecionar(produto); fixture.detectChanges();
  expect(fixture.nativeElement.textContent).toContain('Nenhuma movimentação');
  const recarga = new Subject<PaginaEstoque>(); api.listar.mockReturnValue(recarga); c.registrar(); expect(c.ocupado()).toBe(true);
  recarga.next(pagina); recarga.complete(); expect(c.ocupado()).toBe(false);
 });
 it('permite repetir extrato após falha e exibe lista vazia', () => {
  api.listar.mockReturnValue(of({ ...pagina, content: [] })); criar(); expect(fixture.nativeElement.textContent).toContain('Nenhum produto');
  api.extrato.mockReturnValueOnce(throwError(() => new Error('falha'))); c.selecionar(produto); expect(c.erro()).toContain('Não foi possível');
  c.extrato(); expect(c.historico()?.content).toHaveLength(1);
 });
});
