import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { EstoqueComponent } from './estoque.component';
import { EstoqueService } from '../../core/services/estoque.service';

describe('Fluxo de atualização do estoque mínimo', () => {
  it('sincroniza o formulário com o mínimo recarregado antes da próxima gravação', () => {
    const produto = { produtoId: 7, nome: 'Suco', codigoBarras: '123', ativo: true,
      saldo: 4, estoqueMinimo: 5, baixoEstoque: true };
    const pagina = { content: [produto], number: 0, totalPages: 1, totalElements: 1, size: 20 };
    const atualizado = { ...produto, estoqueMinimo: 12 };
    const api = {
      listar: vi.fn().mockReturnValue(of(pagina)),
      extrato: vi.fn().mockReturnValue(of({ ...pagina, content: [] })),
      minimo: vi.fn().mockReturnValue(of(atualizado))
    };
    TestBed.configureTestingModule({ imports: [EstoqueComponent],
      providers: [{ provide: EstoqueService, useValue: api }] });
    const c = TestBed.createComponent(EstoqueComponent).componentInstance;
    c.selecionar(produto);
    api.listar.mockReturnValue(of({ ...pagina, content: [atualizado] }));
    c.carregar();
    expect(c.minimo.controls.valor.value).toBe(12);
    c.salvarMinimo();
    expect(api.minimo).toHaveBeenCalledWith(7, 12);
  });
});
