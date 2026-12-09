import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { distinctUntilChanged, map, skip, Subscription } from 'rxjs';
import { ComandaService } from '../../core/services/comanda.service';
import { Comanda } from '../../core/models/comanda.model';

@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-comanda-detalhes', imports: [RouterLink, DatePipe],
  template: `<main class="pagina">
    <nav class="trilha" aria-label="Atalhos"><a routerLink="/comandas">← Voltar às comandas</a></nav>
    <div class="cabecalho"><h1>Detalhes da comanda</h1>
      <button type="button" (click)="carregar()" [disabled]="carregando()">Atualizar comanda</button></div>
    @if (carregando()) { <p class="estado" role="status">Carregando comanda…</p> }
    @if (erro()) { <p class="aviso erro" role="alert">{{ erro() }}</p> }
    @if (comanda(); as c) {
      <section class="card">
        <div class="titulo"><h2>Comanda {{ c.numero }}</h2><span class="badge" [class]="c.status">{{ rotulos[c.status] }}</span></div>
        <p class="ajuda">Atualizada em {{ c.dataAtualizacao | date:'dd/MM/yyyy HH:mm:ss':'-0300' }} (horário de Brasília)</p>
        <div class="acoes"><a class="botao primario" [routerLink]="['/comandas', c.numero, 'extrato']">Consultar extrato e itens</a>
        @if (c.status !== 'BLOQUEADA') {
          <a class="botao" routerLink="/pesagem" [queryParams]="{ numero: c.numero }">Registrar pesagem nesta comanda</a>
        }</div>
      </section>
    }
  </main>`,
  styles: [`.card { max-width: 44rem; } .titulo { display: flex; flex-wrap: wrap; align-items: center; gap: .5rem 1rem; margin-bottom: .4rem; }
    h2 { font-size: 1.75rem; font-stretch: 110%; } .acoes { margin-top: 1.5rem; }`]
})
export class ComandaDetalhesComponent {
  private readonly api = inject(ComandaService);
  private readonly destroy = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);
  private id = Number(this.route.snapshot.paramMap.get('id'));
  private consulta?: Subscription;
  readonly comanda = signal<Comanda | null>(null);
  readonly carregando = signal(false);
  readonly erro = signal('');
  readonly rotulos = { LIVRE: 'Livre', EM_USO: 'Em uso', BLOQUEADA: 'Bloqueada' };
  constructor() {
    this.carregar();
    this.route.paramMap?.pipe(map(p => Number(p.get('id'))), distinctUntilChanged(), skip(1),
      takeUntilDestroyed(this.destroy)).subscribe(id => {
      this.consulta?.unsubscribe(); this.carregando.set(false);
      this.id = id; this.comanda.set(null); this.carregar();
    });
  }
  carregar(): void {
    if (this.carregando()) return;
    if (!Number.isSafeInteger(this.id) || this.id <= 0) { this.erro.set('Identificador de comanda inválido.'); return; }
    this.carregando.set(true); this.erro.set(''); this.comanda.set(null);
    this.consulta = this.api.buscar(this.id).pipe(takeUntilDestroyed(this.destroy)).subscribe({
      next: c => { this.comanda.set(c); this.carregando.set(false); },
      error: () => { this.carregando.set(false); this.erro.set('Não foi possível consultar a comanda. Confira o acesso e tente novamente.'); }
    });
  }
}
