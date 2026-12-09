import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../core/services/auth.service';
import { ComandaExtrato, ItemComanda } from '../../core/models/comanda-extrato.model';
import { ComandaExtratoService } from '../../core/services/comanda-extrato.service';
import { ComandaExtratoComponent } from './comanda-extrato.component';

describe('Liberação de comanda sem consumo', () => {
  const item = (status: ItemComanda['status']): ItemComanda => ({ id: 1, tipo: 'PESO', status, produtoId: null,
    descricao: 'Refeição por peso', quantidade: null, pesoEmGramas: 500, precoUnitario: null, precoKg: '50.00', valor: '25.00',
    dataLancamento: '2026-10-02T12:00:00Z', dataCancelamento: status === 'CANCELADO' ? '2026-10-02T12:05:00Z' : null,
    justificativa: status === 'CANCELADO' ? 'Engano' : null, movimentoVendaId: null, movimentoEstornoId: null });
  const extrato = (status: 'EM_USO' | 'LIVRE', itens: ItemComanda[]): ComandaExtrato => ({
    comanda: { id: 70, numero: 9, status, versao: 3, dataCriacao: '2026-10-01T12:00:00Z', dataAtualizacao: '2026-10-01T12:00:00Z' },
    itens, subtotalPeso: '0.00', subtotalUnitarios: '0.00', total: '0.00' });
  const api = { obter: vi.fn(), liberar: vi.fn() };

  function criar(inicial: ComandaExtrato, operador = true) {
    vi.resetAllMocks(); api.obter.mockReturnValue(of(inicial));
    TestBed.configureTestingModule({ imports: [ComandaExtratoComponent], providers: [provideRouter([]),
      { provide: ComandaExtratoService, useValue: api }, { provide: AuthService, useValue: { possuiPerfil: () => operador } },
      { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: () => '9' } } } }] });
    const f = TestBed.createComponent(ComandaExtratoComponent); f.detectChanges();
    const botao = () => Array.from((f.nativeElement as HTMLElement).querySelectorAll('button'))
      .find(b => b.textContent?.includes('Liberar comanda'));
    return { f, c: f.componentInstance, botao };
  }

  it('libera pelo botão quando todos os itens foram cancelados e recarrega o extrato', () => {
    const emUso = extrato('EM_USO', [item('CANCELADO')]);
    const { f, botao } = criar(emUso);
    api.liberar.mockReturnValue(of({ ...emUso.comanda, status: 'LIVRE' }));
    api.obter.mockReturnValue(of(extrato('LIVRE', [])));
    botao()!.click(); f.detectChanges();
    expect(api.liberar).toHaveBeenCalledExactlyOnceWith(emUso.comanda);
    expect(f.nativeElement.textContent).toContain('Livre'); expect(botao()).toBeUndefined();
  });

  it.each([
    ['há item ativo', extrato('EM_USO', [item('CANCELADO'), item('ATIVO')].map((i, n) => ({ ...i, id: n + 1 }))), true],
    ['a comanda está livre', extrato('LIVRE', []), true],
    ['o perfil só consulta', extrato('EM_USO', [item('CANCELADO')]), false]
  ])('não oferece a liberação quando %s', (_, inicial, operador) => {
    const { c, botao } = criar(inicial, operador);
    expect(botao()).toBeUndefined(); c.liberar(); expect(api.liberar).not.toHaveBeenCalled();
  });

  it.each([[409, 'foi alterada'], [0, 'conferir o estado'], [500, 'conferir o estado']])('orienta a conferir após HTTP %i', (status, texto) => {
    const { c } = criar(extrato('EM_USO', [item('CANCELADO')]));
    api.liberar.mockReturnValue(throwError(() => new HttpErrorResponse({ status })));
    c.liberar();
    expect(c.erro()).toContain(texto); expect(c.ocupado()).toBe(false);
  });

  it('envia a versão da comanda à API', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    TestBed.inject(ComandaExtratoService).liberar(extrato('EM_USO', []).comanda).subscribe();
    const http = TestBed.inject(HttpTestingController);
    const req = http.expectOne(environment.apiUrl + '/comandas/70/liberar');
    expect(req.request.method).toBe('PATCH'); expect(req.request.body).toEqual({ versao: 3 });
    req.flush({}); http.verify();
  });
});
