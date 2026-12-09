import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ModalDirective } from './modal.directive';

@Component({ imports: [ModalDirective], template: '<dialog appModal open (fechar)="pedidos = pedidos + 1">Conteúdo</dialog>' })
class HostComponent { pedidos = 0; }

describe('ModalDirective', () => {
  const original = HTMLDialogElement.prototype.showModal;
  const abrir = vi.fn();
  beforeEach(() => { abrir.mockReset(); HTMLDialogElement.prototype.showModal = abrir; });
  afterEach(() => { HTMLDialogElement.prototype.showModal = original; });
  function criar() {
    const f = TestBed.createComponent(HostComponent); f.detectChanges();
    document.body.appendChild(f.nativeElement);
    return { host: f.componentInstance, dialog: f.nativeElement.querySelector('dialog') as HTMLDialogElement };
  }

  it.each([['Esc com foco no dialog', () => new KeyboardEvent('keydown', { key: 'Escape', cancelable: true })],
    ['Esc sem foco no dialog', () => new Event('cancel', { cancelable: true })]])('repassa à tela o fechamento por %s', (_, evento) => {
    const { host, dialog } = criar(); expect(abrir).toHaveBeenCalledOnce();
    const e = evento(); dialog.dispatchEvent(e);
    expect(e.defaultPrevented).toBe(true); expect(host.pedidos).toBe(1);
  });

  it('reabre se o navegador forçar o fechamento e consulta a tela', () => {
    const { host, dialog } = criar(); dialog.dispatchEvent(new Event('close'));
    expect(abrir).toHaveBeenCalledTimes(2); expect(host.pedidos).toBe(1);
  });

  it('mantém o dialog aberto quando o navegador não oferece showModal', () => {
    HTMLDialogElement.prototype.showModal = undefined as unknown as typeof original;
    expect(criar().dialog.hasAttribute('open')).toBe(true);
  });
});
