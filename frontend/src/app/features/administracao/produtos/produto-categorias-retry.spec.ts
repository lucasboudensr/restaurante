import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { ProdutoService } from '../../../core/services/produto.service';
import { ProdutoListComponent } from './produto-list.component';

describe('Categorias na lista de produtos', () => {
  it('deve permitir tentar novamente após falha', async () => {
    const service = {
      listar: vi.fn(() => of({ content: [], number: 0, size: 20, totalElements: 0, totalPages: 0 })),
      listarCategorias: vi.fn()
        .mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status: 503 })))
        .mockReturnValueOnce(of([{ id: 1, nome: 'Bebidas', ativo: true }]))
    };
    await TestBed.configureTestingModule({
      imports: [ProdutoListComponent],
      providers: [provideRouter([]), { provide: ProdutoService, useValue: service }]
    }).compileComponents();

    const fixture: ComponentFixture<ProdutoListComponent> = TestBed.createComponent(ProdutoListComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Tentar carregar categorias');

    const tentar = Array.from(fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>)
      .find(button => button.textContent?.includes('Tentar carregar categorias'))!;
    tentar.click();
    fixture.detectChanges();

    expect(service.listarCategorias).toHaveBeenCalledTimes(2);
    expect(fixture.nativeElement.querySelector('#categoriaId').textContent).toContain('Bebidas');
  });
});
