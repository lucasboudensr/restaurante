import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { ComandaExtrato } from '../../core/models/comanda-extrato.model';
import { ComandaExtratoService } from '../../core/services/comanda-extrato.service';
import { ComandaExtratoComponent } from './comanda-extrato.component';

describe('Recusa do cancelamento e horário do extrato', () => {
  const extrato: ComandaExtrato = {
    comanda: { id: 9, numero: 9, status: 'EM_USO', versao: 1, dataCriacao: '2026-10-01T12:00:00Z', dataAtualizacao: '2026-10-01T12:00:00Z' },
    // 02:30 UTC ainda é o dia anterior em Brasília.
    itens: [{ id: 1, tipo: 'PESO', status: 'ATIVO', produtoId: null, descricao: 'Refeição por peso', quantidade: null, pesoEmGramas: 500,
      precoUnitario: null, precoKg: '50.00', valor: '25.00', dataLancamento: '2026-10-02T02:30:00Z', dataCancelamento: null,
      justificativa: null, movimentoVendaId: null, movimentoEstornoId: null }],
    subtotalPeso: '25.00', subtotalUnitarios: '0.00', total: '25.00'
  };
  const api = { obter: vi.fn(), cancelar: vi.fn() };

  function criar(status = 0) {
    vi.resetAllMocks();
    api.obter.mockReturnValue(of(extrato));
    api.cancelar.mockReturnValue(throwError(() => new HttpErrorResponse({ status })));
    TestBed.configureTestingModule({ imports: [ComandaExtratoComponent], providers: [provideRouter([]),
      { provide: ComandaExtratoService, useValue: api }, { provide: AuthService, useValue: { possuiPerfil: () => true } },
      { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: () => '9' } } } }] });
    const f = TestBed.createComponent(ComandaExtratoComponent); f.detectChanges();
    return f;
  }
  function cancelar(status: number) {
    const c = criar(status).componentInstance;
    c.solicitarCancelamento(extrato.itens[0]); c.justificativa = 'Engano'; c.confirmarCancelamento();
    return c;
  }

  it.each([404, 409])('orienta a atualizar o extrato quando HTTP %i torna a repetição inútil', status => {
    const c = cancelar(status);
    expect(c.erro()).toContain('atualize o extrato'); expect(c.erro()).not.toContain('Tente novamente');
    expect(c.ocupado()).toBe(false);
  });

  it.each([0, 500])('mantém a orientação de repetir em falha incerta (HTTP %i)', status => {
    expect(cancelar(status).erro()).toContain('Tente novamente');
  });

  it('exibe os lançamentos no horário de Brasília', () => {
    expect(criar().nativeElement.textContent).toContain('01/10/2026 23:30:00');
  });
});
