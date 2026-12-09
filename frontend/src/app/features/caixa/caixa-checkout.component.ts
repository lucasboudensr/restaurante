import { ComprovanteComponent } from '../../shared/components/comprovante.component';
import { ChangeDetectionStrategy, Component, HostListener, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { ComandaExtratoService } from '../../core/services/comanda-extrato.service';
import { ComandaExtrato } from '../../core/models/comanda-extrato.model';
import { environment } from '../../../environments/environment';
import { FORMAS_PAGAMENTO } from '../../shared/utils/pagamento';
@Component({changeDetection:ChangeDetectionStrategy.Eager,selector:'app-caixa-checkout',imports:[FormsModule,ComprovanteComponent],
  template: `<main class="pagina">
  <nav class="trilha" aria-label="Atalhos"><a href="/inicio" (click)="navegar($event, '/inicio')">Início</a><a href="/comandas" (click)="navegar($event, '/comandas')">Comandas</a><a href="/minha-conta" (click)="navegar($event, '/minha-conta')">Minha sessão</a></nav>
  <div class="cabecalho"><h1>Frente de caixa</h1></div>
  <div class="card filtros consulta"><label>Comanda <input type="number" [(ngModel)]="numero" [disabled]="ocupado() || !!pendente"></label>
    <button [class.primario]="!extrato()" (click)="consultar()" [disabled]="ocupado() || !!pendente">Consultar extrato</button></div>
  <p class="aviso" [class.sucesso]="vendaConcluida()" [class.erro]="!vendaConcluida()" role="alert">{{mensagem()}}</p>
  @if (extrato(); as e) {
    <div class="checkout">
      <section class="card" aria-labelledby="titulo-comanda"><h2 id="titulo-comanda">Comanda {{e.comanda.numero}}</h2>
        <ul>@for (i of e.itens; track i.id) {
          <li [class.cancelado]="i.status === 'CANCELADO'"><span>{{i.descricao || 'Refeição'}} @if (i.status === 'CANCELADO') { <small>(cancelado)</small> }</span><span class="valor">R$ {{i.valor.replace('.', ',')}}</span></li>
        } @empty { <li>Nenhum item lançado.</li> }</ul>
      </section>
      <section class="card" aria-labelledby="titulo-pagamento"><h2 id="titulo-pagamento">Pagamento</h2>
        <p class="total"><span>Total devido</span><strong>R$ {{formatar(total)}}</strong></p>
        <fieldset [disabled]="ocupado() || !!pendente || confirmar"><legend class="sr-only">Formas de pagamento</legend>
          @for (p of pagamentos; track $index) {
            <div class="pagamento"><select aria-label="Forma de pagamento" [(ngModel)]="p.forma">@for (f of formas; track f.valor) { <option [value]="f.valor">{{f.rotulo}}</option> }</select>
              <input aria-label="Valor do pagamento" placeholder="0,00" [(ngModel)]="p.valor" inputmode="decimal"><button class="perigo" (click)="pagamentos.splice($index,1)">Remover</button></div>
          }
          <button class="pequeno" (click)="pagamentos.push({forma:'PIX',valor:''})">Adicionar pagamento</button>
        </fieldset>
        <dl><div><dt>Informado</dt><dd>R$ {{formatar(pago)}}</dd></div><div><dt>Saldo</dt><dd>R$ {{formatar(saldo)}}</dd></div><div class="troco"><dt>Troco</dt><dd>R$ {{formatar(troco)}}</dd></div></dl>
        @if (confirmar || pendente) {
          <p class="pergunta">Confirma o recebimento e a devolução do troco?</p>
          <div class="acoes"><button class="primario" (click)="finalizar()" [disabled]="ocupado()">Confirmar / repetir finalização</button>
            @if (!pendente) { <button (click)="confirmar=false">Voltar</button> }</div>
        } @else { <button class="primario finalizar" (click)="preparar()">Finalizar venda <kbd>F9</kbd></button> }
      </section>
    </div>
  }
  @if (vendaConcluida(); as id) { <app-comprovante [vendaId]="id"/> }
</main>`,
  styles: [`.consulta input { max-width: 10rem; font-size: 1.25rem; font-weight: 650; }
    .checkout { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr); gap: 1rem; align-items: start; }
    ul { margin: 1rem 0 0; padding: 0; list-style: none; } li { display: flex; justify-content: space-between; gap: 1rem; padding: .7rem 0; border-top: 1px solid var(--inox-200); }
    .valor, dd, .total { font-variant-numeric: tabular-nums; white-space: nowrap; } .valor { font-weight: 600; }
    .cancelado { color: var(--inox-600); } .cancelado .valor { text-decoration: line-through; font-weight: 400; }
    .total { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: .25rem 1rem; margin: 1rem 0; padding: 1rem 1.25rem; border-radius: var(--raio); background: var(--beterraba-800); color: #fff; }
    .total strong { font-size: 2.1rem; font-stretch: 108%; line-height: 1.1; }
    .pagamento { display: grid; grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr) auto; gap: .5rem; margin-bottom: .6rem; }
    dl { margin: 1.25rem 0; } dl div { display: flex; justify-content: space-between; padding: .3rem 0; } dd { margin: 0; font-weight: 600; } .troco { font-size: 1.25rem; font-weight: 650; }
    .pergunta { margin-bottom: .75rem; font-weight: 600; } .finalizar { width: 100%; min-height: 3.25rem; font-size: 1.05rem; }
    @media (max-width: 1080px) { .checkout { grid-template-columns: 1fr; } }
    @media (max-width: 460px) { .pagamento { grid-template-columns: 1fr 1fr; } .pagamento button { grid-column: 1 / -1; } }`]
})
export class CaixaCheckoutComponent {
 readonly formas=FORMAS_PAGAMENTO;
 private router=inject(Router, {optional:true});
 private api=inject(ComandaExtratoService); private http=inject(HttpClient);
 vendaConcluida=signal<number|null>(null); numero=1; extrato=signal<ComandaExtrato|null>(null); ocupado=signal(false); mensagem=signal(''); confirmar=false;
 pagamentos=[{forma:'DINHEIRO',valor:''}]; pendente: object|null=null;
 centavos(v:string):bigint {if(!/^\d{1,16}([.,]\d{1,2})?$/.test(v)) return -1n;const [a,b='']=v.replace(',','.').split('.');return BigInt(a)*100n+BigInt(b.padEnd(2,'0'));}
 formatar(v:bigint){return `${v/100n},${(v%100n).toString().padStart(2,'0')}`;}
 get pago(){return this.pagamentos.reduce((s,p)=>s+(this.centavos(p.valor)>0n?this.centavos(p.valor):0n),0n);}
 get total(){return this.centavos(this.extrato()?.total ?? '0');}
 get saldo(){return this.total>this.pago?this.total-this.pago:0n;}
 get troco(){return this.pago>this.total?this.pago-this.total:0n;}
 consultar(){if(this.ocupado()||this.pendente)return;this.vendaConcluida.set(null);this.confirmar=false;this.extrato.set(null);if(!Number.isSafeInteger(this.numero)||this.numero<1){this.mensagem.set('Comanda inválida.');return;}this.ocupado.set(true);this.api.obter(this.numero).subscribe({next:e=>{this.extrato.set(e);this.pagamentos=[{forma:"DINHEIRO",valor:""}];this.ocupado.set(false);this.confirmar=false;this.mensagem.set('');},error:()=>{this.ocupado.set(false);this.mensagem.set('Não foi possível consultar a comanda.');}});}
 preparar(){if(this.ocupado() || this.pendente || this.vendaConcluida())return;const dinheiro=this.pagamentos.filter(p=>p.forma==='DINHEIRO').reduce((s,p)=>s+this.centavos(p.valor),0n);if(this.extrato()?.comanda.status!=='EM_USO'||this.total<=0n){this.mensagem.set('Comanda inválida para fechamento.');return;}if(!this.pagamentos.length||this.pagamentos.length>50||this.pagamentos.some(p=>this.centavos(p.valor)<=0n)||this.saldo>0n){this.mensagem.set('Pagamento insuficiente ou inválido.');return;}if(this.troco>dinheiro){this.mensagem.set('Troco permitido somente em dinheiro.');return;}this.confirmar=true;this.mensagem.set('');}
 finalizar(){if(this.ocupado()||!this.confirmar||!this.extrato())return;const e=this.extrato()!;this.pendente??={numeroComanda:e.comanda.numero,versao:e.comanda.versao,itensIds:e.itens.filter(i=>i.status==='ATIVO').map(i=>i.id),chaveIdempotencia:crypto.randomUUID(),pagamentos:this.pagamentos.map(p=>({forma:p.forma,valor:p.valor.replace(',','.')}))};this.ocupado.set(true);this.http.post<{id:number;troco:string}>(environment.apiUrl+'/vendas/finalizar',this.pendente).subscribe({next:v=>{this.vendaConcluida.set(v.id);this.mensagem.set('Venda '+v.id+' concluída. Comanda livre. Troco: R$ '+v.troco.replace('.',','));this.pendente=null;this.confirmar=false;this.extrato.set(null);this.ocupado.set(false);},error:e=>{this.ocupado.set(false);const recusada=e.status>=400&&e.status<500&&e.status!==408;if(recusada){this.pendente=null;this.confirmar=false;}this.mensagem.set(e.status===409 && typeof e.error?.mensagem === 'string'?e.error.mensagem:recusada?'Erro de finalização. Consulte a comanda novamente para conferir o resultado antes de tentar outra vez.':'Erro de finalização. Repita para confirmar o resultado.');}});}
 @HostListener('document:keydown.f9', ['$event']) atalho(e:Event){e.preventDefault();this.preparar();}
 @HostListener('window:beforeunload', ['$event']) sair(e:BeforeUnloadEvent){if(this.pendente){e.preventDefault();e.returnValue='';}}
 navegar(event:Event,rota:string){event.preventDefault();if(this.podeSair())void this.router?.navigateByUrl(rota);}
 podeSair(){if(!this.pendente)return true;this.mensagem.set('Aguarde ou repita a finalização pendente antes de sair, para confirmar sem duplicar a venda.');return false;}
}
