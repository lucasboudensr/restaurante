import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { CaixaCheckoutComponent } from './caixa-checkout.component';

describe('Orientação ao operador no caixa', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] }));
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  function finalizar() {
    const c = TestBed.createComponent(CaixaCheckoutComponent).componentInstance;
    const http = TestBed.inject(HttpTestingController);
    c.consultar();
    http.expectOne(r => r.url.endsWith('/comandas/1/extrato'))
      .flush({ comanda: { numero: 1, status: 'EM_USO', versao: 1 }, itens: [{ id: 1, status: 'ATIVO' }], total: '10.00' });
    c.pagamentos = [{ forma: 'DINHEIRO', valor: '20' }]; c.preparar(); c.finalizar();
    return { c, http, envio: http.expectOne(r => r.url.endsWith('/vendas/finalizar')) };
  }

  it.each([400, 403])('não manda repetir uma finalização recusada com HTTP %i', status => {
    const { c, envio } = finalizar();
    envio.flush(null, { status, statusText: 'Recusada' });
    expect(c.pendente).toBeNull();
    expect(c.mensagem()).toContain('Consulte a comanda novamente');
    expect(c.mensagem()).not.toContain('Repita');
  });

  it.each([408, 500])('mantém a repetição segura quando HTTP %i deixa o resultado incerto', status => {
    const { c, envio } = finalizar();
    envio.flush(null, { status, statusText: 'Incerta' });
    expect(c.pendente).not.toBeNull();
    expect(c.mensagem()).toContain('Repita para confirmar');
  });

  it('explica por que a saída foi impedida', () => {
    const { c, envio } = finalizar();
    expect(c.podeSair()).toBe(false);
    expect(c.mensagem()).toContain('finalização pendente');
    envio.flush({ id: 7, troco: '10.00' });
    expect(c.podeSair()).toBe(true);
  });

  it('F9 após concluir não apaga o troco informado', () => {
    const { c, envio } = finalizar();
    envio.flush({ id: 7, troco: '10.00' });
    c.atalho(new Event('keydown'));
    expect(c.mensagem()).toContain('Troco: R$ 10,00');
    expect(c.vendaConcluida()).toBe(7);
  });
});
