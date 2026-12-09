import { ChangeDetectionStrategy, Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, finalize, of, startWith, Subject, Subscription, switchMap } from 'rxjs';
import { Categoria, Produto } from '../../../core/models/produto.model';
import { ProdutoService } from '../../../core/services/produto.service';
import { erroAdministracao } from '../administracao-error';
import { mascararMoeda, moedaParaDecimal, precoValido } from '../parametros/moeda';
import { textoObrigatorio } from '../../../core/validators/texto-obrigatorio';

@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-produto-form',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './produto-form.component.html',
  styleUrls: ['../administracao.scss', './produto-form.component.scss']
})
export class ProdutoFormComponent implements OnInit {
  private readonly service = inject(ProdutoService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly recarregarCategorias = new Subject<void>();
  protected readonly editando = this.route.snapshot.paramMap.has('id');
  protected readonly categorias = signal<Categoria[]>([]);
  protected readonly carregandoCategorias = signal(false);
  protected readonly mensagemCategoriasErro = signal('');
  protected readonly carregando = signal(false);
  protected readonly pronto = signal(!this.editando);
  protected readonly salvando = signal(false);
  protected readonly mensagemErro = signal('');
  protected readonly toast = signal('');
  private id = Number.NaN;
  private consulta?: Subscription;
  private gravacao?: Subscription;
  private toastTimer?: ReturnType<typeof setTimeout>;
  protected readonly formulario = inject(FormBuilder).nonNullable.group({
    codigoBarras: ['', [textoObrigatorio, Validators.maxLength(50)]],
    nome: ['', [textoObrigatorio, Validators.maxLength(150)]],
    preco: ['', precoValido],
    categoriaId: [0, Validators.min(1)]
  });

  ngOnInit(): void {
    this.destroyRef.onDestroy(() => {
      if (this.toastTimer) clearTimeout(this.toastTimer);
    });
    this.recarregarCategorias.pipe(
      startWith(undefined),
      switchMap(() => {
        this.carregandoCategorias.set(true);
        this.mensagemCategoriasErro.set('');
        return this.service.listarCategorias().pipe(
          catchError(erro => {
            this.mensagemCategoriasErro.set(erroAdministracao(erro, 'Não foi possível carregar as categorias. Tente novamente.'));
            return of(null);
          }),
          finalize(() => this.carregandoCategorias.set(false))
        );
      }),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(categorias => {
      if (categorias) this.categorias.set(categorias.filter(categoria => categoria.ativo));
    });
    if (this.editando) {
      (this.route.paramMap ?? of(this.route.snapshot.paramMap)).pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe(params => {
          const valor = params.get('id') ?? '';
          this.id = /^\d+$/.test(valor) ? Number(valor) : Number.NaN;
          this.carregar();
        });
    }
  }

  protected carregar(): void {
    this.gravacao?.unsubscribe();
    this.toast.set('');
    this.consulta?.unsubscribe();
    this.pronto.set(false);
    this.formulario.reset();
    if (!Number.isSafeInteger(this.id) || this.id <= 0) {
      this.mensagemErro.set('O produto informado não é válido. Volte à lista e selecione um produto.');
      return;
    }
    this.carregando.set(true);
    this.mensagemErro.set('');
    this.consulta = this.service.buscar(this.id).pipe(takeUntilDestroyed(this.destroyRef),
      finalize(() => this.carregando.set(false))).subscribe({
      next: produto => { this.exibir(produto); this.pronto.set(true); },
      error: erro => this.mensagemErro.set(erroAdministracao(erro, 'Não foi possível carregar o produto. Tente novamente.'))
    });
  }

  protected aplicarMascara(event: Event): void {
    const input = event.target as HTMLInputElement;
    const valor = mascararMoeda(input.value);
    this.formulario.controls.preco.setValue(valor);
    input.value = valor;
  }

  protected selecionar(event: Event): void { (event.target as HTMLInputElement).select(); }

  protected salvar(): void {
    if (this.salvando() || !this.pronto()) return;
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }
    const valores = this.formulario.getRawValue();
    const preco = moedaParaDecimal(valores.preco);
    if (preco === null) {
      this.formulario.controls.preco.markAsTouched();
      return;
    }
    this.salvando.set(true);
    this.mensagemErro.set('');
    const dados = {
      codigoBarras: valores.codigoBarras.trim(),
      nome: valores.nome.trim(),
      preco,
      categoriaId: valores.categoriaId
    };
    const requisicao = this.editando ? this.service.atualizar(this.id, dados) : this.service.criar(dados);
    this.gravacao = requisicao.pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.salvando.set(false))).subscribe({
      next: produto => {
        this.exibir(produto);
        const mensagem = this.editando ? 'Produto atualizado com sucesso.' : 'Produto criado com sucesso.';
        this.mostrarToast(mensagem);
        if (!this.editando) {
          void this.router.navigate(['/admin/produtos'], { state: { mensagemSucesso: mensagem } });
        }
      },
      error: erro => this.mensagemErro.set(erroAdministracao(erro,
        'Não foi possível salvar o produto. Confira os dados e tente novamente.',
        'Já existe um produto com este código de barras.'))
    });
  }

  private exibir(produto: Produto): void {
    this.formulario.reset({
      codigoBarras: produto.codigoBarras,
      nome: produto.nome,
      preco: mascararMoeda(produto.preco.toFixed(2).replace('.', '')),
      categoriaId: produto.categoria.id
    });
  }

  private mostrarToast(mensagem: string): void {
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toast.set(mensagem);
    this.toastTimer = setTimeout(() => this.toast.set(''), 3500);
  }

  protected tentarCategoriasNovamente(): void { this.recarregarCategorias.next(); }

  protected cancelar(): void { void this.router.navigate(['/admin/produtos']); }
}
