import '@angular/common/locales/global/pt';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { VendaConsultaService, VendaResumo } from '../../core/services/venda-consulta.service';

import { ComprovanteComponent } from '../../shared/components/comprovante.component';

@Component({changeDetection:ChangeDetectionStrategy.Eager,selector:'app-historico-vendas',imports:[DatePipe,DecimalPipe,ComprovanteComponent],
  template: `<main class="pagina">
  <div class="cabecalho"><div><h1>Histórico de vendas</h1><p class="descricao">Vendas finalizadas, no horário de Brasília.</p></div></div>
  @if (erro()) { <div class="aviso erro"><span role="alert">{{erro()}}</span><button class="pequeno" (click)="carregar(pagina)" [disabled]="ocupado()">Tentar novamente</button></div> }
  @if (ocupado()) { <p class="estado" role="status">Carregando…</p> }
  @if (vendas().length) {
    <section class="card" aria-label="Vendas finalizadas">
      @for (v of vendas(); track v.id) {
        <article><div><h2>Venda {{v.id}}</h2><p class="ajuda">Comanda {{v.numeroComanda}} · {{v.dataFinalizacao | date:'dd/MM/yyyy HH:mm':'-0300'}}</p></div>
          <strong>R$ {{v.total | number:'1.2-2':'pt-BR'}}</strong><app-comprovante [vendaId]="v.id"/></article>
      }
    </section>
  }
  @if (!ocupado() && !erro() && !vendas().length) { <p class="card estado">Nenhuma venda disponível.</p> }
  <nav class="paginacao" aria-label="Paginação de vendas"><span>@if (paginas > 0) { Página {{pagina + 1}} de {{paginas}} }</span>
    <div class="acoes"><button (click)="carregar(pagina-1)" [disabled]="ocupado() || pagina===0">Anterior</button>
      <button (click)="carregar(pagina+1)" [disabled]="ocupado() || pagina+1>=paginas">Próxima</button></div></nav>
</main>`,
  styles: [`article { display: grid; grid-template-columns: minmax(0, 1fr) auto auto; align-items: center; gap: .75rem 2rem; padding: 1rem 0; border-bottom: 1px solid var(--inox-200); }
    article:first-child { padding-top: 0; } article:last-child { padding-bottom: 0; border: 0; }
    h2 { font-size: 1rem; } strong { font-size: 1.1rem; font-variant-numeric: tabular-nums; text-align: right; }
    @media (max-width: 640px) { article { grid-template-columns: 1fr auto; } app-comprovante { grid-column: 1 / -1; } }`]
})
export class HistoricoVendasComponent {
 private api=inject(VendaConsultaService); vendas=signal<VendaResumo[]>([]);erro=signal('');ocupado=signal(false);pagina=0;paginas=0;
 constructor(){this.carregar(0);}
 carregar(pagina:number){if(this.ocupado()||pagina<0)return;this.ocupado.set(true);this.erro.set('');this.vendas.set([]);
 this.api.listar(pagina).subscribe({next:r=>{this.vendas.set(r.content);this.pagina=pagina;this.paginas=r.totalPages;this.ocupado.set(false);},error:()=>{this.erro.set('Não foi possível consultar as vendas.');this.ocupado.set(false);}});}
}
