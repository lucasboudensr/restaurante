import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { ComandaService } from './comanda.service';
import { Comanda } from '../models/comanda.model';
import { environment } from '../../../environments/environment';

describe('ComandaService', () => {
  let service: ComandaService; let http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(ComandaService); http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());
  it('consulta comandas', () => {
    service.listar().subscribe(comandas => expect(comandas).toEqual([]));
    const req = http.expectOne(environment.apiUrl + '/comandas');
    expect(req.request.method).toBe('GET'); req.flush([]);
  });
  it.each(['bloquear', 'desbloquear'] as const)('envia versão para %s', acao => {
    const comanda = { id: 9, versao: 3 } as Comanda;
    service.alterar(comanda, acao).subscribe();
    const req = http.expectOne(environment.apiUrl + '/comandas/9/' + acao);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({ versao: 3 });
    req.flush({ ...comanda, versao: 4 });
  });
});
