import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

const TRACOS = {
  inicio: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z',
  caixa: 'M4 10h16v10H4zM7 10V4h7v6M8 14h.01M12 14h.01M16 14h.01M8 17h8',
  pesagem: 'M4 5h16M12 5v3M5 20V11a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v9zM12 17l2-3M9 15a3 3 0 0 1 6 0',
  comandas: 'M6 3h12v18H6zM10 6.5h4M9 11h6M9 14h6M9 17h3',
  vendas: 'M5 3v18l2.5-2 2.5 2 2-2 2 2 2.5-2 2.5 2V3zM9 8h6M9 12h6',
  relatorios: 'M4 20h16M7 16v-5M12 16V5M17 16V9',
  produtos: 'M9 3h6M10 3v4l-2 3v11h8V10l-2-3V3M8 14h8',
  estoque: 'M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8',
  codigo: 'M4 6v12M8 6v12M11 6v12M15 6v12M17 6v12M20 6v12',
  categorias: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  usuarios: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20c0-4 2.5-6 6-6s6 2 6 6M16 4.5a3.5 3.5 0 0 1 0 6M18 14.5c2 .8 3 2.7 3 5.5',
  preco: 'M4 4h8l8 8-8 8-8-8zM8.5 8.5h.01',
  sessao: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4.5 3.5-6.5 8-6.5s8 2 8 6.5',
  status: 'M3 12h4l3-7 4 14 3-7h4',
  menu: 'M4 7h16M4 12h16M4 17h16',
  fechar: 'M6 6l12 12M18 6L6 18'
} as const;

export type NomeIcone = keyof typeof TRACOS;

@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-icone',
  template: `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.75"
    stroke-linecap="round" stroke-linejoin="round"><path [attr.d]="traco()" /></svg>`,
  styles: [`:host { display: inline-flex; flex-shrink: 0; } svg { width: 1.3em; height: 1.3em; }`]
})
export class IconeComponent {
  readonly nome = input.required<NomeIcone>();
  protected readonly traco = computed(() => TRACOS[this.nome()]);
}
