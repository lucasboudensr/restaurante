import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { of, throwError } from 'rxjs';
import { EstoqueComponent } from './estoque.component';
import { EstoqueService } from '../../core/services/estoque.service';

describe('Recuperação de consultas e movimentos de estoque', () => {
  const produto = { produtoId: 7, nome: 'Suco', codigoBarras: '123', ativo: true, saldo: 4, estoqueMinimo: 0, baixoEstoque: false };
  const pagina = { content: [produto], number: 0, totalPages: 1, totalElements: 1, size: 20 };
  const api = { listar: vi.fn(), extrato: vi.fn(), movimentar: vi.fn() };
  beforeEach(() => {
    vi.resetAllMocks(); api.listar.mockReturnValue(of(pagina)); api.extrato.mockReturnValue(of({ ...pagina, content: [] }));
    TestBed.configureTestingModule({ imports: [EstoqueComponent], providers: [{ provide: EstoqueService, useValue: api }] });
  });
  it('consulta o resultado idempotente da saída mesmo depois que o saldo local diminuiu', () => {
    const c = TestBed.createComponent(EstoqueComponent).componentInstance;
    c.selecionar(produto); c.movimento.patchValue({ tipo: 'SAIDA', quantidade: 4 });
    api.movimentar.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 0 })));
    c.registrar();
    api.listar.mockReturnValue(of({ ...pagina, content: [{ ...produto, saldo: 0 }] })); c.carregar();
    api.movimentar.mockReturnValue(of({})); c.registrar();
    expect(api.movimentar).toHaveBeenCalledTimes(2);
    expect(api.movimentar.mock.calls[0]).toEqual(api.movimentar.mock.calls[1]);
    expect(c.sucesso()).toContain('registrada');
  });
  it('não exibe o extrato antigo após falha ao atualizar', () => {
    const c = TestBed.createComponent(EstoqueComponent).componentInstance;
    c.selecionar(produto); expect(c.historico()).not.toBeNull();
    api.extrato.mockReturnValue(throwError(() => new Error())); c.extrato();
    expect(c.historico()).toBeNull(); expect(c.erro()).not.toBe('');
  });
});
