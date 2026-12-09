import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { EstoqueComponent } from './estoque.component';
import { EstoqueService } from '../../core/services/estoque.service';

describe('Paginação do estoque', () => {
  const produto = { produtoId: 7, nome: 'Suco', codigoBarras: '123', ativo: true, saldo: 4, estoqueMinimo: 5, baixoEstoque: true };
  const pagina = { content: [produto], number: 0, size: 20, totalElements: 21, totalPages: 2 };
  // 02:30 UTC ainda é o dia anterior em Brasília.
  const movimento = { id: 1, produtoId: 7, chave: 'c', tipo: 'ENTRADA', quantidade: 4, justificativa: '', data: '2026-09-02T02:30:00Z',
    saldoAnterior: 0, saldoPosterior: 4, usuarioId: 1, responsavel: 'Operador' };
  const api = { listar: vi.fn(), extrato: vi.fn() };

  function criar() {
    vi.resetAllMocks();
    api.listar.mockReturnValue(of(pagina));
    api.extrato.mockReturnValue(of({ ...pagina, content: [movimento] }));
    TestBed.configureTestingModule({ imports: [EstoqueComponent], providers: [{ provide: EstoqueService, useValue: api }] });
    const f = TestBed.createComponent(EstoqueComponent); f.detectChanges();
    return f;
  }

  it('avança na consulta aplicada, sem misturar filtro ainda não consultado', () => {
    const f = criar(); const c = f.componentInstance;
    c.filtros.setValue({ filtro: 'suco', baixo: false, ativo: '' }); c.carregar();
    c.filtros.controls.filtro.setValue('água');
    const proxima = [...f.nativeElement.querySelectorAll('nav button')].find((b: Element) => b.textContent === 'Próxima') as HTMLButtonElement;
    proxima.click();
    expect(api.listar).toHaveBeenLastCalledWith('suco', false, '', 1);
  });

  it('ignora páginas fora do intervalo', () => {
    const c = criar().componentInstance;
    c.mudarPagina(-1); c.mudarPagina(2);
    expect(api.listar).toHaveBeenCalledTimes(1);
  });

  it('exibe o extrato no horário de Brasília', () => {
    const f = criar(); f.componentInstance.selecionar(produto); f.detectChanges();
    expect(f.nativeElement.textContent).toContain('01/09/2026 23:30:00');
  });
});
