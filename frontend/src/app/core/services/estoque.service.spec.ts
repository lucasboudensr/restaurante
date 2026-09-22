import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { EstoqueService } from './estoque.service';
import { environment } from '../../../environments/environment';

describe('EstoqueService', () => {
 let service: EstoqueService; let http: HttpTestingController;
 const url = environment.apiUrl + '/estoque';
 beforeEach(() => {
  TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
  service = TestBed.inject(EstoqueService); http = TestBed.inject(HttpTestingController);
 });
 afterEach(() => http.verify());
 it('envia filtros e paginação sem restringir ativos por padrão', () => {
  service.listar().subscribe();
  const padrao = http.expectOne(r => r.url === url); expect(padrao.request.params.has('ativo')).toBe(false); padrao.flush({});
  service.listar('suco', true, 'false', 2).subscribe();
  const req = http.expectOne(r => r.url === url);
  expect(req.request.params.get('filtro')).toBe('suco'); expect(req.request.params.get('baixo')).toBe('true');
  expect(req.request.params.get('ativo')).toBe('false'); expect(req.request.params.get('page')).toBe('2'); req.flush({});
 });
 it('consulta extrato e envia mínimo e chave de movimentação', () => {
  service.extrato(7).subscribe(); http.expectOne(url + '/7/extrato?page=0').flush({});
  service.minimo(7, 3).subscribe(); const minimo = http.expectOne(url + '/7/minimo');
  expect(minimo.request.method).toBe('PUT'); expect(minimo.request.body).toEqual({ estoqueMinimo: 3 }); minimo.flush({});
  const dados = { chave: 'chave', tipo: 'ENTRADA' as const, quantidade: 4, justificativa: '' };
  service.movimentar(7, dados).subscribe(); const movimento = http.expectOne(url + '/7/movimentacoes');
  expect(movimento.request.method).toBe('POST'); expect(movimento.request.body).toEqual(dados); movimento.flush({});
 });
});
