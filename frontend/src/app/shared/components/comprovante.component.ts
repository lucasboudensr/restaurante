import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { ComprovanteService } from '../../core/services/comprovante.service';
import { salvarArquivo } from '../utils/arquivo';

@Component({changeDetection:ChangeDetectionStrategy.Eager,selector:'app-comprovante', template:`
@if(vendaId() > 0){<button class="pequeno" (click)="emitir('pdf')" [disabled]="ocupado()">Abrir PDF</button>
<button class="pequeno" (click)="emitir('docx')" [disabled]="ocupado()">Baixar DOCX</button>}
<span class="erro" role="alert">{{erro()}}</span>`,
  styles: [`:host { display: flex; flex-wrap: wrap; align-items: center; gap: .5rem; } span:empty { display: none; }`]})
export class ComprovanteComponent {
  vendaId=input.required<number>(); ocupado=signal(false); erro=signal('');
  private api=inject(ComprovanteService);
  emitir(formato:'pdf'|'docx') {
    if(this.ocupado() || !Number.isSafeInteger(this.vendaId()) || this.vendaId()<=0)return;
    const vendaId=this.vendaId();
    const janela=formato==='pdf'?window.open('about:blank','_blank'):null;
    if(janela)janela.opener=null;
    this.ocupado.set(true);this.erro.set('');
    this.api.obter(vendaId,formato).subscribe({next:blob=>{
      try{salvarArquivo(blob,`comprovante-${vendaId}.${formato}`,janela);}catch{this.erro.set('Não foi possível abrir o comprovante.');}
      this.ocupado.set(false);
    },error:()=>{janela?.close();this.ocupado.set(false);this.erro.set('Comprovante indisponível ou acesso não autorizado.');}});
  }
}
