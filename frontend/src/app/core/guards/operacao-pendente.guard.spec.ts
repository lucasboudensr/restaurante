import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { of, Subject, throwError } from 'rxjs';
import { operacaoPendenteGuard } from './operacao-pendente.guard';
import { BalancaComponent } from '../../features/balanca/balanca.component';
import { ComandaExtratoComponent } from '../../features/comandas/comanda-extrato.component';
import { ComandaService } from '../services/comanda.service';
import { ComandaExtratoService } from '../services/comanda-extrato.service';
import { AuthService } from '../services/auth.service';
import { ComandaExtrato } from '../models/comanda-extrato.model';
import { routes } from '../../app.routes';

@Component({ template: 'Início' }) class InicioTesteComponent {}

describe('Proteção de operações pendentes ao navegar', () => {
  const peso = { id: 1, numeroComanda: 42, pesoEmGramas: 500, precoKg: '59.90', valor: '29.95', tipo: 'PESO' };
  const extrato: ComandaExtrato = { comanda: { id: 42, numero: 42, status: 'EM_USO', versao: 1,
    dataCriacao: '2026-10-01T12:00:00Z', dataAtualizacao: '2026-10-01T12:00:00Z' },
    itens: [], subtotalPeso: '0.00', subtotalUnitarios: '0.00', total: '0.00' };
  const api = { precoPesagem: vi.fn(), lancarPeso: vi.fn(), obter: vi.fn(), adicionar: vi.fn() };
  beforeEach(() => {
    vi.resetAllMocks(); api.precoPesagem.mockReturnValue(of({ precoKg: '59.90' })); api.obter.mockReturnValue(of(extrato));
    TestBed.configureTestingModule({ providers: [provideRouter([
      { path: 'pesagem', component: BalancaComponent, canDeactivate: [operacaoPendenteGuard], runGuardsAndResolvers: 'paramsOrQueryParamsChange' },
      { path: 'comandas/:numero/extrato', component: ComandaExtratoComponent, canDeactivate: [operacaoPendenteGuard], runGuardsAndResolvers: 'paramsOrQueryParamsChange' },
      { path: 'inicio', component: InicioTesteComponent }
    ]), { provide: ComandaService, useValue: api }, { provide: ComandaExtratoService, useValue: api },
      { provide: AuthService, useValue: { possuiPerfil: () => true } }] });
  });
  it('impede saída e troca da comanda até a pesagem ser confirmada', async () => {
    const h = await RouterTestingHarness.create();
    const c = await h.navigateByUrl('/pesagem?numero=42', BalancaComponent);
    api.lancarPeso.mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status: 408 })));
    c.peso = 500; c.confirmar(); h.fixture.detectChanges();
    await h.navigateByUrl('/inicio'); expect(TestBed.inject(Router).url).toBe('/pesagem?numero=42');
    await h.navigateByUrl('/pesagem?numero=43'); expect(c.numero).toBe(42);
    const evento = new Event('beforeunload', { cancelable: true }); c.antesDeSair(evento as BeforeUnloadEvent);
    expect(evento.defaultPrevented).toBe(true);
    api.lancarPeso.mockReturnValue(of(peso)); c.confirmar(); h.fixture.detectChanges();
    expect(c.podeSair()).toBe(true);
    await h.navigateByUrl('/inicio'); expect(TestBed.inject(Router).url).toBe('/inicio');
  });
  it('protege a chave unitária ao sair ou tentar trocar o número do extrato', async () => {
    const h = await RouterTestingHarness.create();
    const c = await h.navigateByUrl('/comandas/42/extrato', ComandaExtratoComponent);
    api.adicionar.mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status: 0 })));
    c.codigoBarras = '123'; c.adicionar(); const pedido = c.pendente(); h.fixture.detectChanges();
    await h.navigateByUrl('/inicio'); expect(TestBed.inject(Router).url).toBe('/comandas/42/extrato');
    await h.navigateByUrl('/comandas/43/extrato'); expect(c.numero).toBe(42); expect(c.pendente()).toBe(pedido);
    const evento = new Event('beforeunload', { cancelable: true }); c.antesDeSair(evento as BeforeUnloadEvent);
    expect(evento.defaultPrevented).toBe(true);
    api.adicionar.mockReturnValue(of(extrato)); c.adicionar(); h.fixture.detectChanges();
    expect(c.podeSair()).toBe(true);
    await h.navigateByUrl('/inicio'); expect(TestBed.inject(Router).url).toBe('/inicio');
  });
  it('permite saída sem operação pendente e bloqueia cancelamento em andamento', async () => {
    const h = await RouterTestingHarness.create();
    const c = await h.navigateByUrl('/comandas/42/extrato', ComandaExtratoComponent);
    const evento = new Event('beforeunload', { cancelable: true }); c.antesDeSair(evento as BeforeUnloadEvent);
    expect(evento.defaultPrevented).toBe(false);
    c.cancelando.set({ id: 1 } as never); c.ocupado.set(true); expect(c.podeSair()).toBe(false);
    c.ocupado.set(false); expect(c.podeSair()).toBe(true);
  });
  it('configura proteção em todas as rotas de pesagem e extrato', () => {
    for (const path of ['pesagem','balanca','comandas/:numero/extrato']) {
      expect(routes.find(r => r.path === path)!.canDeactivate).toEqual([operacaoPendenteGuard]);
    }
  });
});
