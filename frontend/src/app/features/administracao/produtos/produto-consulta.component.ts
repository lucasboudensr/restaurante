import '@angular/common/locales/global/pt';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { CurrencyPipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ProdutoService } from '../../../core/services/produto.service';
import { Produto } from '../../../core/models/produto.model';

@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-produto-consulta', imports: [FormsModule, RouterLink, CurrencyPipe], styleUrl: '../administracao.scss',
  template: `<nav class="trilha" aria-label="Atalhos"><a routerLink="/admin/produtos">← Voltar aos produtos</a></nav>
    <div class="cabecalho"><div><h1>Consultar código de barras</h1>
      <p class="descricao">Leia com um leitor de código de barras ou digite o código completo.</p></div></div>
    <form class="card filtros" (ngSubmit)="consultar()">
      <div class="busca"><label for="codigo-consulta">Código de barras</label>
        <input id="codigo-consulta" name="codigo" [(ngModel)]="codigo" required maxlength="50" [disabled]="carregando()" /></div>
      <button class="primario" type="submit" [disabled]="carregando()">Consultar produto</button>
    </form>
    @if (carregando()) { <p class="estado" role="status">Consultando produto…</p> }
    @if (erro()) { <p class="aviso erro" role="alert">{{ erro() }}</p> }
    @if (produto(); as p) {
      <section class="card" aria-label="Produto encontrado"><h2>{{ p.nome }}</h2>
        <dl><div><dt>Código de barras</dt><dd>{{ p.codigoBarras }}</dd></div><div><dt>Categoria</dt><dd>{{ p.categoria.nome }}</dd></div>
          <div><dt>Preço unitário</dt><dd>{{ p.preco | currency:'BRL':'symbol':'1.2-2':'pt-BR' }}</dd></div><div><dt>Situação</dt><dd>{{ p.ativo ? 'Ativo' : 'Inativo' }}</dd></div></dl>
        <div class="acoes"><a class="botao" [routerLink]="['/admin/produtos', p.id, 'editar']">Editar produto</a>
          <a class="botao" routerLink="/admin/estoque" [queryParams]="{ filtro: p.codigoBarras }">Consultar estoque deste produto</a></div>
      </section>
    }`,
  styles: [`dl { display: grid; grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr)); gap: 1rem; margin: 1.25rem 0 1.5rem; }
    dt { color: var(--inox-600); font-size: .875rem; } dd { margin: .15rem 0 0; font-weight: 600; overflow-wrap: anywhere; }`]
})
export class ProdutoConsultaComponent {
  private readonly api = inject(ProdutoService);
  private readonly destroy = inject(DestroyRef);
  codigo = '';
  readonly produto = signal<Produto | null>(null);
  readonly carregando = signal(false);
  readonly erro = signal('');
  consultar(): void {
    if (this.carregando()) return;
    this.produto.set(null); this.erro.set('');
    const codigo = this.codigo.trim();
    if (!codigo || codigo.length > 50) { this.erro.set('Informe um código de barras de até 50 caracteres.'); return; }
    this.carregando.set(true);
    this.api.buscarPorCodigoBarras(codigo).pipe(takeUntilDestroyed(this.destroy)).subscribe({
      next: p => { this.produto.set(p); this.carregando.set(false); },
      error: (e: HttpErrorResponse) => {
        this.carregando.set(false);
        this.erro.set(e.status === 404 ? 'Produto ativo não encontrado. Confira o código e a situação do cadastro.' : 'Não foi possível consultar o produto. Tente novamente.');
      }
    });
  }
}
