import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Assinatura do sistema: um prato visto de cima cuja borda é o mostrador da balança. */
@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-marca',
  template: `<svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke-linecap="round">
      <circle cx="24" cy="24" r="21" stroke="currentColor" stroke-width="3.5" />
      <path d="M24 9.5v4M13.7 13.7l2.9 2.9M9.5 24h4M34.5 24h4" stroke="currentColor" stroke-width="2.5" />
      <path d="M24 24l9.9-9.9" stroke="var(--gema-400)" stroke-width="4" />
      <circle cx="24" cy="24" r="4" fill="var(--gema-400)" />
    </svg>
    <span class="nome">Restaurante <span>Self-service</span></span>`,
  styles: [`:host { display: inline-flex; align-items: center; gap: .7rem; color: inherit; }
    svg { width: 2.25rem; height: 2.25rem; flex-shrink: 0; }
    .nome { font-size: 1.1rem; font-weight: 720; font-stretch: 112%; line-height: 1.1; letter-spacing: -.01em; }
    .nome span { display: block; font-size: .8125rem; font-weight: 500; font-stretch: 100%; letter-spacing: 0; opacity: .8; }`]
})
export class MarcaComponent {}
