import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComandaService } from './comanda.service';
import { environment } from '../../../environments/environment';

describe('API de pesagem', () => {
  it('consulta preço e envia peso e chave ao número da comanda', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const api = TestBed.inject(ComandaService); const http = TestBed.inject(HttpTestingController);
    api.precoPesagem().subscribe(r => expect(r.precoKg).toBe('59.90'));
    http.expectOne(environment.apiUrl + '/comandas/pesagem/preco-kg').flush({ precoKg: '59.90' });
    api.lancarPeso(42, 500, 'chave').subscribe();
    const req = http.expectOne(environment.apiUrl + '/comandas/42/itens/peso');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ pesoEmGramas: 500, chaveIdempotencia: 'chave' });
    req.flush({}); http.verify();
  });
});
