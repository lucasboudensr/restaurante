import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ProdutoService } from '../../../core/services/produto.service';
import { Categoria } from '../../../core/models/produto.model';

@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-categoria-list', imports: [RouterLink], styleUrl: '../administracao.scss',
  template: `<div class="cabecalho"><div><h1>Categorias</h1><p class="descricao">Consulte as categorias cadastradas e sua situação.</p></div>
      <div class="acoes"><a class="botao" routerLink="/admin/produtos">Consultar produtos</a>
        <button type="button" (click)="carregar()" [disabled]="carregando()">Atualizar categorias</button></div></div>
    @if (erro()) { <p class="aviso erro" role="alert">{{ erro() }}</p> }
    @if (carregando()) { <p class="estado" role="status">Carregando categorias…</p> }
    @if (!carregando() && !erro()) {
      <div class="card tabela"><table><caption class="sr-only">Categorias cadastradas</caption><thead><tr><th>Nome</th><th>Situação</th></tr></thead>
        <tbody>@for (c of categorias(); track c.id) {
          <tr><td>{{ c.nome }}</td><td><span class="badge" [class.ativo]="c.ativo">{{ c.ativo ? 'Ativa' : 'Inativa' }}</span></td></tr>
        } @empty { <tr><td colspan="2" class="estado">Nenhuma categoria cadastrada.</td></tr> }</tbody>
      </table></div>
    }`
})
export class CategoriaListComponent {
  private readonly api = inject(ProdutoService);
  private readonly destroy = inject(DestroyRef);
  readonly categorias = signal<Categoria[]>([]);
  readonly carregando = signal(false);
  readonly erro = signal('');
  constructor() { this.carregar(); }
  carregar(): void {
    if (this.carregando()) return;
    this.carregando.set(true); this.erro.set(''); this.categorias.set([]);
    this.api.listarCategorias().pipe(takeUntilDestroyed(this.destroy)).subscribe({
      next: c => { this.categorias.set(c); this.carregando.set(false); },
      error: () => { this.carregando.set(false); this.erro.set('Não foi possível carregar as categorias. Tente novamente.'); }
    });
  }
}
