import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { of } from 'rxjs';
import { ComandaExtratoComponent } from './comanda-extrato.component';
import { ComandaDetalhesComponent } from './comanda-detalhes.component';
import { BalancaComponent } from '../balanca/balanca.component';
import { ComandaService } from '../../core/services/comanda.service';
import { ComandaExtratoService } from '../../core/services/comanda-extrato.service';
import { AuthService } from '../../core/services/auth.service';
import { ComandaExtrato } from '../../core/models/comanda-extrato.model';

describe('Troca de comanda na mesma tela', () => {
  const api = { obter: vi.fn(), buscar: vi.fn(), precoPesagem: vi.fn() };
  const comanda = { id: 42, numero: 42, status: 'EM_USO' as const, versao: 1,
    dataCriacao: '2026-10-01T12:00:00Z', dataAtualizacao: '2026-10-01T12:00:00Z' };
  beforeEach(() => {
    vi.resetAllMocks();
    api.obter.mockImplementation(numero => of({ comanda: { ...comanda, id: numero, numero }, itens: [],
      subtotalPeso: '0.00', subtotalUnitarios: '0.00', total: '0.00' } satisfies ComandaExtrato));
    api.buscar.mockImplementation(id => of({ ...comanda, id, numero: id }));
    api.precoPesagem.mockReturnValue(of({ precoKg: '59.90' }));
    TestBed.configureTestingModule({ providers: [provideRouter([
      { path: 'comandas/:numero/extrato', component: ComandaExtratoComponent },
      { path: 'comandas/:id/detalhes', component: ComandaDetalhesComponent },
      { path: 'pesagem', component: BalancaComponent }
    ]), { provide: AuthService, useValue: { possuiPerfil: () => true } },
      { provide: ComandaExtratoService, useValue: api }, { provide: ComandaService, useValue: api }] });
  });
  it('carrega o novo extrato sem manter itens da comanda anterior', async () => {
    const h = await RouterTestingHarness.create('/comandas/42/extrato');
    await h.navigateByUrl('/comandas/43/extrato');
    expect(api.obter).toHaveBeenLastCalledWith(43);
    expect(h.routeNativeElement!.querySelector('h1')!.textContent).toContain('43');
  });
  it('carrega os detalhes do novo id', async () => {
    const h = await RouterTestingHarness.create('/comandas/42/detalhes');
    await h.navigateByUrl('/comandas/43/detalhes');
    expect(api.buscar).toHaveBeenLastCalledWith(43);
    expect(h.routeNativeElement!.querySelector('h2')!.textContent).toContain('43');
  });
  it('atualiza a comanda da pesagem e limpa o peso ao trocar o parâmetro', async () => {
    const h = await RouterTestingHarness.create('/pesagem?numero=42');
    const c = await h.navigateByUrl('/pesagem?numero=42', BalancaComponent);
    const campoPeso = h.routeNativeElement!.querySelector('#peso') as HTMLInputElement;
    campoPeso.value = '500'; campoPeso.dispatchEvent(new Event('input', { bubbles: true }));
    await h.fixture.whenStable();
    await h.navigateByUrl('/pesagem?numero=43');
    expect(c.numero).toBe(43); expect(c.peso).toBeNull();
  });
});
