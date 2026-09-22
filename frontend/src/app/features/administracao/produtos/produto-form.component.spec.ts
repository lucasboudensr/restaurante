import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { Categoria, Produto } from '../../../core/models/produto.model';
import { ProdutoService } from '../../../core/services/produto.service';
import { ProdutoFormComponent } from './produto-form.component';

describe('ProdutoFormComponent', () => {
  const categoria: Categoria = { id: 1, nome: 'Bebidas', ativo: true };
  const produto: Produto = {
    id: 7, codigoBarras: '00123', nome: 'Café', preco: 12.9, categoria,
    ativo: true, dataCriacao: '2026-09-01T12:00:00Z', dataAtualizacao: '2026-09-01T12:00:00Z'
  };
  const service = { listarCategorias: vi.fn(), buscar: vi.fn(), criar: vi.fn(), atualizar: vi.fn() };
  let fixture: ComponentFixture<ProdutoFormComponent>;

  beforeEach(async () => {
    vi.resetAllMocks();
    service.listarCategorias.mockReturnValue(of([categoria]));
    await TestBed.configureTestingModule({
      imports: [ProdutoFormComponent],
      providers: [
        provideRouter([{ path: 'admin/produtos', pathMatch: 'full', redirectTo: '' }]),
        { provide: ProdutoService, useValue: service },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({}) } } }
      ]
    }).compileComponents();
  });

  function criar(): void {
    fixture = TestBed.createComponent(ProdutoFormComponent);
    fixture.detectChanges();
  }

  function preencher(): void {
    const elemento = (id: string) => fixture.nativeElement.querySelector(`#${id}`) as HTMLInputElement | HTMLSelectElement;
    elemento('codigoBarras').value = '00123'; elemento('codigoBarras').dispatchEvent(new Event('input'));
    elemento('nome').value = 'Café'; elemento('nome').dispatchEvent(new Event('input'));
    elemento('preco').value = '1290'; elemento('preco').dispatchEvent(new Event('input'));
    const categoria = elemento('categoriaId') as HTMLSelectElement;
    categoria.selectedIndex = 1; categoria.dispatchEvent(new Event('change'));
    fixture.detectChanges();
  }

  it('deve validar campos obrigatórios antes de cadastrar', () => {
    criar();
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    expect(service.criar).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('Informe um código');
    expect(fixture.nativeElement.textContent).toContain('Informe um preço');
  });

  it('deve aplicar máscara, enviar dados e exibir toast ao criar', () => {
    service.criar.mockReturnValue(of(produto));
    criar(); preencher();
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    expect(service.criar).toHaveBeenCalledWith({
      codigoBarras: '00123', nome: 'Café', preco: '12.90', categoriaId: 1
    });
    expect(fixture.nativeElement.querySelector('.toast').textContent).toContain('criado');
  });

  it('deve carregar e atualizar produto existente', async () => {
    service.buscar.mockReturnValue(of(produto));
    await TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [ProdutoFormComponent],
      providers: [
        provideRouter([{ path: 'admin/produtos', pathMatch: 'full', redirectTo: '' }]),
        { provide: ProdutoService, useValue: service },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: '7' }) } } }
      ]
    }).compileComponents();
    fixture = TestBed.createComponent(ProdutoFormComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('#nome').value).toBe('Café');
    expect(fixture.nativeElement.querySelector('#preco').value).toBe('12,90');
    service.atualizar.mockReturnValue(of(produto));
    fixture.nativeElement.querySelector('#nome').value = 'Café novo';
    fixture.nativeElement.querySelector('#nome').dispatchEvent(new Event('input'));
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    expect(service.atualizar).toHaveBeenCalledWith(7, expect.objectContaining({ nome: 'Café novo' }));
  });

  it('deve exibir conflito ao falhar a gravação', () => {
    service.criar.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 409 })));
    criar(); preencher();
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role=alert]').textContent).toContain('código de barras');
  });
});
