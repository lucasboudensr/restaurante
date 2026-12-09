import '@angular/common/locales/global/pt';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Relatorio, RelatorioService } from '../../core/services/relatorio.service';
import { rotuloPagamento } from '../../shared/utils/pagamento';
@Component({changeDetection:ChangeDetectionStrategy.Eager,selector:'app-dashboard',imports:[DatePipe,DecimalPipe,FormsModule],
  template: `<main class="pagina">
  <div class="cabecalho"><div><h1>Relatórios de vendas</h1>
    <p class="descricao">Vendas finalizadas, com datas inclusivas no horário de Brasília. Clientes atendidos corresponde ao número de vendas.</p></div></div>
  <form class="filtros" (ngSubmit)="consultar()">
    <label>Início <input name="inicio" type="date" [(ngModel)]="inicio" required [disabled]="ocupado()"></label>
    <label>Fim <input name="fim" type="date" [(ngModel)]="fim" required [disabled]="ocupado()"></label>
    <button class="primario" [disabled]="ocupado()">Consultar</button>
  </form>
  <p class="aviso erro" role="alert">{{erro()}}</p>
  @if (ocupado()) { <p class="estado" role="status">Carregando indicadores…</p> }
  @else if (!dados() && !erro()) { <p class="card estado">Escolha as datas de início e fim para ver os indicadores do período.</p> }
  @if (dados(); as r) {
    <h2>Período: {{r.inicio | date:'dd/MM/yyyy'}} a {{r.fim | date:'dd/MM/yyyy'}}</h2>
    <section class="cards" aria-label="Indicadores">
      <article class="card destaque"><span>Faturamento</span><strong>R$ {{r.faturamento | number:'1.2-2':'pt-BR'}}</strong></article>
      <article class="card"><span>Clientes atendidos</span><strong>{{r.clientesAtendidos | number:'1.0-0':'pt-BR'}}</strong></article>
      <article class="card"><span>Quilogramas comercializados</span><strong>{{r.quilogramasComercializados | number:'1.3-3':'pt-BR'}} kg</strong></article>
      <article class="card"><span>Ticket médio</span><strong>R$ {{r.ticketMedio | number:'1.2-2':'pt-BR'}}</strong></article>
    </section>
    @if (r.clientesAtendidos === 0) { <p class="card estado">Nenhuma venda finalizada neste período.</p> } @else {
      <div class="paineis">
        <section class="card"><h2>Evolução de vendas</h2>
          <ul aria-label="Faturamento por dia">@for (d of r.vendasPorDia; track d.dia) {
            <li><span>{{d.dia | date:'dd/MM/yyyy'}}</span><span class="valor">R$ {{d.faturamento | number:'1.2-2':'pt-BR'}} <small>{{d.clientesAtendidos}} {{d.clientesAtendidos === 1 ? 'venda' : 'vendas'}}</small></span>
              <meter [max]="maxVendas(r)" [value]="d.faturamento" aria-label="Faturamento do dia"></meter></li>
          }</ul>
        </section>
        <section class="card"><h2>Distribuição por pagamento</h2>
          <p class="ajuda">Valores líquidos: o troco é descontado do dinheiro.</p>
          <ul>@for (p of r.pagamentos; track p.forma) {
            <li><span>{{rotuloPagamento(p.forma)}}</span><span class="valor">R$ {{p.valor | number:'1.2-2':'pt-BR'}}</span>
              <meter [max]="r.faturamento" [value]="p.valor" aria-label="Participação no faturamento"></meter></li>
          }</ul>
        </section>
        <section class="card largo"><h2>Produtos unitários mais vendidos</h2>
          @if (!r.produtos.length) { <p class="estado">Nenhum produto unitário vendido.</p> } @else {
            <div class="tabela"><table><thead><tr><th>Produto</th><th class="numero">Quantidade</th><th class="numero">Valor</th></tr></thead>
              <tbody>@for (p of r.produtos; track p.produtoId) { <tr><td>{{p.descricao}}</td><td class="numero">{{p.quantidade}}</td><td class="numero">R$ {{p.valor | number:'1.2-2':'pt-BR'}}</td></tr> }</tbody></table></div>
          }
        </section>
      </div>
    }
  }
</main>`,
  styles: [`.cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr)); gap: 1rem; margin: 1rem 0; }
    article span { color: var(--inox-600); font-size: .875rem; }
    article strong { display: block; margin-top: .35rem; font-size: 1.6rem; font-weight: 700; letter-spacing: -.01em; white-space: nowrap; }
    .destaque { border-color: var(--beterraba-800); background: var(--beterraba-800); color: #fff; } .destaque span { color: var(--beterraba-200); }
    .paineis { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 22rem), 1fr)); gap: 1rem; align-items: start; }
    .largo { grid-column: 1 / -1; } .card h2 { margin-bottom: .75rem; }
    ul { display: grid; gap: .9rem; margin: 1rem 0 0; padding: 0; list-style: none; }
    li { display: flex; flex-wrap: wrap; justify-content: space-between; gap: .25rem 1rem; font-size: .9375rem; }
    .valor { font-weight: 600; font-variant-numeric: tabular-nums; } .valor small { margin-left: .5rem; color: var(--inox-600); font-weight: 400; }
    meter { appearance: none; display: block; width: 100%; height: .6rem; border: 0; border-radius: 0 4px 4px 0; background: var(--inox-100); overflow: hidden; }
    meter::-webkit-meter-inner-element { display: block; height: 100%; }
    meter::-webkit-meter-bar { display: block; position: static; transform: none; height: .6rem; margin: 0; border: 0; border-radius: 0; background: var(--inox-100); }
    meter::-webkit-meter-optimum-value { height: .6rem; border-radius: 0 4px 4px 0; background: var(--beterraba-600); }
    meter::-moz-meter-bar { border-radius: 0 4px 4px 0; background: var(--beterraba-600); }`]
})
export class DashboardComponent {
 readonly rotuloPagamento=rotuloPagamento;
 private api=inject(RelatorioService);inicio='';fim='';dados=signal<Relatorio|null>(null);ocupado=signal(false);erro=signal('');
 maxVendas(r:Relatorio){return r.vendasPorDia.reduce((max,d)=>Math.max(max,d.faturamento),1);}
 consultar(){if(this.ocupado())return;this.dados.set(null);this.erro.set('');
 if(!this.dataValida(this.inicio)||!this.dataValida(this.fim)||this.inicio>this.fim){this.erro.set('Informe um período válido, com início anterior ou igual ao fim.');return;}
 this.ocupado.set(true);this.api.obter(this.inicio,this.fim).subscribe({next:r=>{this.dados.set(r);this.ocupado.set(false);},error:()=>{this.erro.set('Não foi possível consultar os relatórios. Verifique o período e seu acesso.');this.ocupado.set(false);}});}
 private dataValida(v:string){if(!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;const ano=Number(v.slice(0,4));if(ano<2000||ano>9998)return false;const d=new Date(v+'T00:00:00Z');return !isNaN(d.valueOf())&&d.toISOString().slice(0,10)===v;}
}
