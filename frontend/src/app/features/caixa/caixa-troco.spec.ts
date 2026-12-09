import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { CaixaCheckoutComponent } from './caixa-checkout.component';

it('informa o troco da venda concluída no formato brasileiro', () => {
  TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
  const c = TestBed.createComponent(CaixaCheckoutComponent).componentInstance; const http = TestBed.inject(HttpTestingController);
  c.consultar(); http.expectOne(r => r.url.endsWith('/comandas/1/extrato')).flush({ comanda: { numero: 1, status: 'EM_USO', versao: 1 }, itens: [], total: '10.00' });
  c.pagamentos = [{ forma: 'DINHEIRO', valor: '20,04' }]; c.preparar(); c.finalizar();
  http.expectOne(r => r.url.endsWith('/vendas/finalizar')).flush({ id: 3, troco: '10.04' });
  expect(c.mensagem()).toContain('Troco: R$ 10,04'); http.verify();
});
