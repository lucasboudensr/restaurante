import { AfterViewInit, Directive, ElementRef, inject, output } from '@angular/core';

/** Abre o dialog na camada modal do navegador, deixando o menu e o restante da página inacessíveis. */
@Directive({
  selector: 'dialog[appModal]',
  host: { '(keydown.escape)': 'solicitar($event)', '(cancel)': 'solicitar($event)', '(close)': 'reabrir()' }
})
export class ModalDirective implements AfterViewInit {
  private readonly dialog = inject<ElementRef<HTMLDialogElement>>(ElementRef).nativeElement;
  /** Pedido de fechamento por Esc. A tela decide, pois pode haver operação pendente. */
  readonly fechar = output<void>();

  ngAfterViewInit(): void { this.abrir(); }

  protected solicitar(evento: Event): void {
    // "cancel" cobre o Esc sem foco no dialog, como após desabilitar o botão que estava focado.
    evento.preventDefault();
    this.fechar.emit();
  }

  protected reabrir(): void {
    // O navegador pode forçar o fechamento em Esc repetido; o estado da tela continua mandando.
    if (!this.dialog.isConnected) return;
    this.abrir();
    this.fechar.emit();
  }

  private abrir(): void {
    if (typeof this.dialog.showModal !== 'function') return;
    this.dialog.removeAttribute('open');
    this.dialog.showModal();
  }
}
