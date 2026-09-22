import { HttpErrorResponse } from '@angular/common/http';
import localePt from '@angular/common/locales/pt';
import { registerLocaleData } from '@angular/common';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { Categoria, PaginaProdutos, Produto } from '../../../core/models/produto.model';
import { ProdutoService } from '../../../core/services/produto.service';
import { ProdutoListComponent } from './produto-list.component';

describe('ProdutoListComponent', () => {
  registerLocaleData(localePt);
  const categorias: Categoria[] = [
    { id: 1, nome: 'Bebidas', ativo: true },
    { id: 2, nome: 'Inativas', ativo: false }
  ];
  const produto: Produto = {
    id: 7, codigoBarras: '00123', nome: 'Café', preco: 12.9,
    categoria: categorias[0], ativo: true, dataCriacao: '2026-09-01T12:00:00Z',
    dataAtualizacao: '2026-09-01T12:00:00Z'
  };
  const pagina: PaginaProdutos = { content: [produto], number: 0, size: 20, totalElements: 21, totalPages: 2 };
  const service = { listar: vi.fn(), listarCategorias: vi.fn(), inativar: vi.fn() };
  let fixture: ComponentFixture<ProdutoListComponent>;

  beforeEach(async () => {
    vi.resetAllMocks();
    service.listar.mockReturnValue(of(pagina));
    service.listarCategorias.mockReturnValue(of(categorias));
    await TestBed.configureTestingModule({
      imports: [ProdutoListComponent],
      providers: [provideRouter([]), { provide: ProdutoService, useValue: service }]
    }).compileComponents();
  });

  function criar(): void {
    fixture = TestBed.createComponent(ProdutoListComponent);
    fixture.detectChanges();
  }

  function botao(texto: string): HTMLButtonElement {
    return Array.from(fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>)
      .find(botao => botao.textContent?.trim() === texto)!;
  }

  it('deve renderizar produto, categoria, preço, status e ocultar categorias inativas', () => {
    criar();
    expect(fixture.nativeElement.textContent).toContain('Café');
    expect(fixture.nativeElement.textContent).toContain('R$ 12,90');
    expect(fixture.nativeElement.querySelector('.badge').textContent).toBe('Ativo');
    expect(fixture.nativeElement.querySelector('#categoriaId option:last-child').textContent).not.toContain('Inativas');
  });

  it('deve aplicar texto, categoria, tamanho e navegar pelas páginas', () => {
    criar();
    const busca = fixture.nativeElement.querySelector('#filtro') as HTMLInputElement;
    busca.value = '  café  '; busca.dispatchEvent(new Event('input'));
    const categoria = fixture.nativeElement.querySelector('#categoriaId') as HTMLSelectElement;
    categoria.selectedIndex = 1; categoria.dispatchEvent(new Event('change'));
    const tamanho = fixture.nativeElement.querySelector('#tamanho') as HTMLSelectElement;
    tamanho.selectedIndex = 0; tamanho.dispatchEvent(new Event('change'));
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    expect(service.listar).toHaveBeenLastCalledWith('café', 1, 0, 10);
    service.listar.mockReturnValue(of({ ...pagina, number: 1 }));
    botao('Próxima').click(); fixture.detectChanges();
    expect(service.listar).toHaveBeenLastCalledWith('café', 1, 1, 10);
    botao('Anterior').click();
    expect(service.listar).toHaveBeenLastCalledWith('café', 1, 0, 10);
  });

  it('deve inativar produto após confirmação da API', () => {
    service.inativar.mockReturnValue(of(void 0));
    criar();
    botao('Inativar').click(); fixture.detectChanges();
    expect(service.inativar).toHaveBeenCalledWith(7);
    expect(fixture.nativeElement.querySelector('.badge').textContent).toBe('Inativo');
    expect(fixture.nativeElement.querySelector('[role=status]').textContent).toContain('inativado');
  });

  it('deve mostrar erro e permitir nova tentativa ao falhar a listagem', () => {
    service.listar.mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status: 500 })))
      .mockReturnValueOnce(of(pagina));
    criar();
    expect(fixture.nativeElement.querySelector('[role=alert]').textContent).toContain('Não foi possível carregar');
    botao('Tentar novamente').click(); fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Café');
  });

  it('deve cancelar uma consulta anterior e mostrar estado vazio', () => {
    const primeira = new Subject<PaginaProdutos>();
    service.listar.mockReturnValueOnce(primeira).mockReturnValueOnce(of({ ...pagina, content: [], totalElements: 0, totalPages: 0 }));
    criar();
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Nenhum produto encontrado');
  });
});
