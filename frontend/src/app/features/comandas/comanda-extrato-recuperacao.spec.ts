import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { of, Subject, throwError } from 'rxjs';
import { ComandaExtratoComponent } from './comanda-extrato.component';
import { ComandaExtratoService } from '../../core/services/comanda-extrato.service';
import { AuthService } from '../../core/services/auth.service';
import { ComandaExtrato } from '../../core/models/comanda-extrato.model';

describe('Recuperação de lançamentos unitários', () => {
  const extrato: ComandaExtrato = { comanda: { id: 42, numero: 42, status: 'EM_USO', versao: 1,
    dataCriacao: '2026-10-01T12:00:00Z', dataAtualizacao: '2026-10-01T12:00:00Z' },
    itens: [], subtotalPeso: '0.00', subtotalUnitarios: '0.00', total: '0.00' };
  const api = { obter: vi.fn(), adicionar: vi.fn() };
  beforeEach(() => {
    vi.resetAllMocks(); api.obter.mockReturnValue(of(extrato));
    TestBed.configureTestingModule({ imports: [ComandaExtratoComponent], providers: [provideRouter([]),
      { provide: AuthService, useValue: { possuiPerfil: () => true } },
      { provide: ComandaExtratoService, useValue: api },
      { provide: ActivatedRoute, useValue: { snapshot: { paramMap: new Map([['numero','42']]) } } }] });
  });
  it.each([408,200,201,503])('preserva a chave se HTTP %s não confirma o resultado', status => {
    api.adicionar.mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status })));
    const c = TestBed.createComponent(ComandaExtratoComponent).componentInstance;
    c.codigoBarras = '00123'; c.quantidade = 2; c.abrirAdicao(); c.adicionar();
    const pedido = c.pendente();
    expect(pedido).not.toBeNull(); expect(c.erro()).toContain('sem duplicar');
    api.adicionar.mockReturnValue(of(extrato)); c.adicionar();
    expect(api.adicionar.mock.calls[1]).toEqual(api.adicionar.mock.calls[0]); expect(c.pendente()).toBeNull();
  });
});
