import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { catchError, finalize, of, startWith, Subject, switchMap } from 'rxjs';
import { Categoria, PaginaProdutos, Produto } from '../../../core/models/produto.model';
import { ProdutoService } from '../../../core/services/produto.service';
import { erroAdministracao } from '../administracao-error';

@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-produto-list',
  imports: [CurrencyPipe, ReactiveFormsModule, RouterLink],
  templateUrl: './produto-list.component.html',
  styleUrls: ['../administracao.scss', './produto-list.component.scss']
})
export class ProdutoListComponent {
  private readonly service = inject(ProdutoService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly recarregar = new Subject<void>();
  private readonly recarregarCategorias = new Subject<void>();
  private consulta = { filtro: '', categoriaId: undefined as number | undefined, page: 0, size: 20 };
  protected readonly formulario = inject(FormBuilder).nonNullable.group({
    filtro: ['', Validators.maxLength(150)],
    categoriaId: [0],
    size: [20]
  });
  protected readonly pagina = signal<PaginaProdutos | null>(null);
  protected readonly categorias = signal<Categoria[]>([]);
  protected readonly carregandoCategorias = signal(false);
  protected readonly mensagemCategoriasErro = signal('');
  protected readonly carregando = signal(false);
  protected readonly mensagemErro = signal('');
  protected readonly mensagemSucesso = signal('');
  protected readonly toast = signal('');
  protected readonly inativandoId = signal<number | null>(null);

  constructor() {
    const estado = this.router.getCurrentNavigation()?.extras.state
      ?? (typeof history !== 'undefined' ? history.state : null);
    if (estado && typeof estado['mensagemSucesso'] === 'string') {
      this.toast.set(estado['mensagemSucesso']);
      if (typeof history !== 'undefined') history.replaceState({}, document.title);
    }
    this.recarregarCategorias.pipe(
      startWith(undefined),
      switchMap(() => {
        this.carregandoCategorias.set(true);
        this.mensagemCategoriasErro.set('');
        return this.service.listarCategorias().pipe(
          catchError(erro => {
            this.mensagemCategoriasErro.set(erroAdministracao(erro, 'Não foi possível carregar as categorias.'));
            return of(null);
          }),
          finalize(() => this.carregandoCategorias.set(false))
        );
      }),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(categorias => {
      if (categorias) this.categorias.set(categorias.filter(categoria => categoria.ativo));
    });
    this.recarregar.pipe(startWith(undefined), switchMap(() => {
      this.carregando.set(true);
      this.mensagemErro.set('');
      const { filtro, categoriaId, page, size } = this.consulta;
      return this.service.listar(filtro, categoriaId, page, size).pipe(
        catchError(erro => {
          this.mensagemErro.set(erroAdministracao(erro, 'Não foi possível carregar os produtos. Tente novamente.'));
          return of(null);
        }),
        finalize(() => this.carregando.set(false))
      );
    }), takeUntilDestroyed(this.destroyRef)).subscribe(pagina => this.pagina.set(pagina));
  }

  protected filtrar(): void {
    if (this.formulario.invalid || this.inativandoId() !== null) {
      this.formulario.markAllAsTouched();
      return;
    }
    const valores = this.formulario.getRawValue();
    this.consulta = {
      filtro: valores.filtro.trim(),
      categoriaId: valores.categoriaId || undefined,
      page: 0,
      size: valores.size
    };
    this.mensagemSucesso.set('');
    this.recarregar.next();
  }

  protected limpar(): void {
    this.formulario.reset({ filtro: '', categoriaId: 0, size: 20 });
    this.filtrar();
  }

  protected mudarPagina(page: number): void {
    if (this.carregando() || this.inativandoId() !== null || page < 0 || page >= (this.pagina()?.totalPages ?? 0)) return;
    this.consulta = { ...this.consulta, page };
    this.recarregar.next();
  }

  protected tentarNovamente(): void { this.recarregar.next(); }
  protected tentarCategoriasNovamente(): void { this.recarregarCategorias.next(); }

  protected inativar(produto: Produto): void {
    if (this.inativandoId() !== null || this.carregando() || !produto.ativo) return;
    this.inativandoId.set(produto.id);
    this.mensagemErro.set('');
    this.mensagemSucesso.set('');
    this.service.inativar(produto.id).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.inativandoId.set(null))
    ).subscribe({
      next: () => {
        this.pagina.update(pagina => pagina && ({
          ...pagina, content: pagina.content.map(item => item.id === produto.id ? { ...item, ativo: false } : item)
        }));
        this.mensagemSucesso.set('Produto inativado com sucesso.');
      },
      error: erro => this.mensagemErro.set(erroAdministracao(erro, 'Não foi possível inativar o produto. Tente novamente.'))
    });
  }
}
