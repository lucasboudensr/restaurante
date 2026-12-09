import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { CaixaCheckoutComponent } from './caixa-checkout.component';

describe('Contexto do comprovante no caixa', () => {
  it('remove a venda anterior ao consultar outra comanda, inclusive se a consulta falhar', () => {
    TestBed.configureTestingModule({providers: [provideHttpClient(), provideHttpClientTesting()]});
    const fixture = TestBed.createComponent(CaixaCheckoutComponent);
    const caixa = fixture.componentInstance;
    caixa.vendaConcluida.set(42);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Abrir PDF');
    caixa.numero = 2;
    caixa.consultar();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).not.toContain('Abrir PDF');
    const http = TestBed.inject(HttpTestingController);
    http.expectOne(r => r.url.endsWith('/comandas/2/extrato')).flush({}, {status: 404, statusText: 'Not Found'});
    expect(caixa.vendaConcluida()).toBeNull();
    http.verify();
  });
});
