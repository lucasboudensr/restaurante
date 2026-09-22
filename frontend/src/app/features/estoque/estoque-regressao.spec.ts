import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { EstoqueComponent } from './estoque.component';
import { EstoqueService } from '../../core/services/estoque.service';

describe('Regressões de atualização do estoque', () => {
 const produto = { produtoId: 7, nome: 'Suco', codigoBarras: '123', ativo: true, saldo: 4, estoqueMinimo: 5, baixoEstoque: true };
 const pagina = { content: [produto], number: 0, totalPages: 1, totalElements: 1, size: 20 };
 const api = { listar: vi.fn(), extrato: vi.fn(), movimentar: vi.fn(), minimo: vi.fn() };
 beforeEach(() => {
  vi.resetAllMocks(); api.listar.mockReturnValue(of(pagina)); api.extrato.mockReturnValue(of({ ...pagina, content: [] })); api.movimentar.mockReturnValue(of({}));
  TestBed.configureTestingModule({ imports: [EstoqueComponent], providers: [{ provide: EstoqueService, useValue: api }] });
 });
 it('recarrega saldo confirmado mesmo com filtro editado e inválido', () => {
  const c = TestBed.createComponent(EstoqueComponent).componentInstance;
  c.selecionar(produto); c.filtros.controls.filtro.setValue('x'.repeat(151));
  api.listar.mockReturnValue(of({ ...pagina, content: [{ ...produto, saldo: 5, baixoEstoque: false }] }));
  c.registrar(); expect(api.listar).toHaveBeenCalledTimes(2);
  expect(api.listar).toHaveBeenLastCalledWith('', false, '', 0); expect(c.pagina()?.content[0].saldo).toBe(5);
 });
 it('atualiza detalhe selecionado após consulta manual', () => {
  const c = TestBed.createComponent(EstoqueComponent).componentInstance; c.selecionar(produto);
  api.listar.mockReturnValue(of({ ...pagina, content: [{ ...produto, saldo: 9 }] })); c.carregar();
  expect(c.selecionado()?.saldo).toBe(9);
 });
 it('volta à última página válida quando uma movimentação remove o último produto do filtro', () => {
  const c = TestBed.createComponent(EstoqueComponent).componentInstance;
  api.listar.mockReturnValueOnce(of({ ...pagina, number: 1, totalPages: 2 })); c.carregar(1); c.selecionar(produto);
  api.listar.mockReturnValueOnce(of({ ...pagina, content: [], number: 1, totalPages: 1 })).mockReturnValueOnce(of(pagina));
  c.registrar(); expect(api.listar).toHaveBeenLastCalledWith('', false, '', 0); expect(c.pagina()?.number).toBe(0);
 });
});
