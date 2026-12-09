import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { of, Subject, throwError } from 'rxjs';
import { ComandaExtratoComponent } from './comanda-extrato.component';
import { ComandaExtratoService } from '../../core/services/comanda-extrato.service';
import { AuthService } from '../../core/services/auth.service';
import { ComandaExtrato } from '../../core/models/comanda-extrato.model';
import { routes } from '../../app.routes';
import { authGuard } from '../../core/guards/auth.guard';
import { roleGuard } from '../../core/guards/role.guard';
import { environment } from '../../../environments/environment';

const item = { id: 1, tipo: 'UNITARIO' as const, status: 'ATIVO' as const, produtoId: 1,
  descricao: 'Suco', quantidade: 2, pesoEmGramas: null, precoUnitario: '7.25', precoKg: null,
  valor: '14.50', dataLancamento: '2026-10-01T12:00:00Z', dataCancelamento: null,
  justificativa: null, movimentoVendaId: 1, movimentoEstornoId: null };
const extrato: ComandaExtrato = { comanda: { id: 98, numero: 98, status: 'EM_USO', versao: 1,
  dataCriacao: '2026-01-01T12:00:00Z', dataAtualizacao: '2026-01-01T12:00:00Z' },
  itens: [item], subtotalPeso: '0.00', subtotalUnitarios: '14.50', total: '14.50' };

describe('Extrato da comanda US07', () => {
  const api = { obter: vi.fn(), adicionar: vi.fn(), cancelar: vi.fn() };
  const auth = { possuiPerfil: vi.fn() };
  let numero = '98';
  beforeEach(() => {
    vi.resetAllMocks(); numero = '98';
    api.obter.mockReturnValue(of(extrato)); api.adicionar.mockReturnValue(of(extrato));
    api.cancelar.mockReturnValue(of({ ...extrato, total: '0.00', subtotalUnitarios: '0.00',
      itens: [{ ...item, status: 'CANCELADO', justificativa: 'Pedido errado', dataCancelamento: item.dataLancamento }] }));
    auth.possuiPerfil.mockReturnValue(true);
    TestBed.configureTestingModule({ imports: [ComandaExtratoComponent], providers: [provideRouter([]),
      { provide: ComandaExtratoService, useValue: api }, { provide: AuthService, useValue: auth },
      { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: () => numero } } } }] });
  });
  function criar() { const f = TestBed.createComponent(ComandaExtratoComponent); f.detectChanges(); return f; }
  it('mostra itens e totais vindos da API e sinaliza cancelamento', () => {
    const f = criar(); const c = f.componentInstance;
    expect(f.nativeElement.textContent).toContain('14,50');
    c.solicitarCancelamento(item); c.justificativa = 'Pedido errado'; c.confirmarCancelamento(); f.detectChanges();
    expect(f.nativeElement.textContent).toContain('Cancelado');
    expect(f.nativeElement.textContent).toContain('Pedido errado');
    expect(c.extrato()!.total).toBe('0.00'); expect(f.nativeElement.querySelector('.cancelado')).toBeTruthy();
  });
  it('abre e fecha o modal e adiciona código lido e quantidade', () => {
    const c = criar().componentInstance; c.abrirAdicao(); expect(c.modal()).toBe(true);
    c.fecharAdicao(); expect(c.modal()).toBe(false); c.abrirAdicao();
    c.codigoBarras = ' 12345 '; c.quantidade = 2; c.adicionar();
    expect(api.adicionar).toHaveBeenCalledWith(98, { codigoBarras: '12345', quantidade: 2, chaveIdempotencia: expect.any(String) });
    expect(c.modal()).toBe(false); expect(c.codigoBarras).toBe(''); expect(c.quantidade).toBe(1);
  });
  it.each([null, 0, -1, 1.5, 2147483648])('recusa quantidade inválida %s', quantidade => {
    const c = criar().componentInstance; c.codigoBarras = '123'; c.quantidade = quantidade; c.adicionar();
    expect(api.adicionar).not.toHaveBeenCalled(); expect(c.erro()).not.toBe('');
  });
  it.each(['', ' ', 'a'.repeat(51)])('recusa código inválido', codigo => {
    const c = criar().componentInstance; c.codigoBarras = codigo; c.adicionar(); expect(api.adicionar).not.toHaveBeenCalled();
  });
  it('não envia em duplicidade e mantém a chave após resposta incerta', () => {
    const c = criar().componentInstance; c.abrirAdicao(); c.codigoBarras = '123';
    const resposta = new Subject<ComandaExtrato>(); api.adicionar.mockReturnValue(resposta);
    c.adicionar(); c.adicionar(); c.fecharAdicao(); expect(api.adicionar).toHaveBeenCalledTimes(1);
    resposta.error(new HttpErrorResponse({ status: 0 })); c.fecharAdicao();
    expect(c.modal()).toBe(true); expect(c.erro()).toContain('sem duplicar');
    c.solicitarCancelamento(item); expect(c.cancelando()).toBeNull();
    api.adicionar.mockReturnValue(of(extrato)); c.adicionar();
    expect(api.adicionar.mock.calls[1]).toEqual(api.adicionar.mock.calls[0]);
  });
  it.each([403,404,409,400,500])('trata falha HTTP %s na adição', status => {
    const c = criar().componentInstance; c.codigoBarras = '123';
    api.adicionar.mockReturnValue(throwError(() => new HttpErrorResponse({ status })));
    c.adicionar(); expect(c.erro()).not.toBe(''); expect(c.ocupado()).toBe(false);
    expect(c.pendente() === null).toBe(status < 500);
  });
  it('exige confirmação e justificativa antes de cancelar', () => {
    const c = criar().componentInstance;
    c.confirmarCancelamento(); expect(api.cancelar).not.toHaveBeenCalled();
    c.solicitarCancelamento(item); expect(api.cancelar).not.toHaveBeenCalled();
    c.confirmarCancelamento(); expect(api.cancelar).not.toHaveBeenCalled();
    c.justificativa = 'a'.repeat(501); c.confirmarCancelamento(); expect(api.cancelar).not.toHaveBeenCalled();
    c.desistirCancelamento(); expect(c.cancelando()).toBeNull();
    c.solicitarCancelamento(item); c.justificativa = ' Erro '; c.confirmarCancelamento();
    expect(api.cancelar).toHaveBeenCalledWith(98, 1, 'Erro'); expect(c.cancelando()).toBeNull();
  });
  it('bloqueia envio duplo do cancelamento e permite repetir uma falha', () => {
    const c = criar().componentInstance; c.solicitarCancelamento(item); c.justificativa = 'Erro';
    const resposta = new Subject<ComandaExtrato>(); api.cancelar.mockReturnValue(resposta);
    c.confirmarCancelamento(); c.confirmarCancelamento(); c.desistirCancelamento();
    expect(api.cancelar).toHaveBeenCalledTimes(1); expect(c.cancelando()).toBe(item);
    resposta.error(new Error()); expect(c.erro()).toContain('apenas uma vez');
    api.cancelar.mockReturnValue(of(extrato)); c.confirmarCancelamento(); expect(c.cancelando()).toBeNull();
  });
  it('restringe as operações por perfil, estado e status do item', () => {
    auth.possuiPerfil.mockReturnValue(false); const f = criar(); const c = f.componentInstance;
    c.abrirAdicao(); c.codigoBarras = '123'; c.adicionar(); c.solicitarCancelamento(item);
    expect(c.modal()).toBe(false); expect(c.cancelando()).toBeNull(); expect(api.adicionar).not.toHaveBeenCalled();
    expect(f.nativeElement.textContent).not.toContain('Adicionar produto unitário');
  });
  it('não lança em comanda livre nem cancela item já cancelado', () => {
    const c = criar().componentInstance;
    c.solicitarCancelamento({ ...item, status: 'CANCELADO' }); expect(c.cancelando()).toBeNull();
    c.extrato.set({ ...extrato, comanda: { ...extrato.comanda, status: 'LIVRE' } });
    c.abrirAdicao(); c.adicionar(); c.solicitarCancelamento(item);
    expect(c.modal()).toBe(false); expect(c.cancelando()).toBeNull(); expect(api.adicionar).not.toHaveBeenCalled();
  });
  it('trata carga inválida, falha e recuperação do extrato', () => {
    numero = 'abc'; const c = criar().componentInstance;
    expect(api.obter).not.toHaveBeenCalled(); expect(c.erro()).toContain('inválido');
  });
  it('permite atualizar após erro e evita cargas paralelas', () => {
    api.obter.mockReturnValueOnce(throwError(() => new Error())); const c = criar().componentInstance;
    expect(c.extrato()).toBeNull(); expect(c.erro()).not.toBe('');
    const resposta = new Subject<ComandaExtrato>(); api.obter.mockReturnValue(resposta);
    c.carregar(); c.carregar(); c.abrirAdicao(); expect(api.obter).toHaveBeenCalledTimes(2);
    resposta.next(extrato); expect(c.extrato()).toBe(extrato); expect(c.ocupado()).toBe(false);
  });
  it('renderiza pesagem e comanda sem itens', () => {
    const f = criar(); const c = f.componentInstance;
    c.extrato.set({ ...extrato, itens: [{ ...item, tipo: 'PESO', pesoEmGramas: 500, precoKg: '59.90' }] }); f.detectChanges();
    expect(f.nativeElement.textContent).toContain('500 g'); expect(f.nativeElement.textContent).toContain('59,90/kg');
    c.extrato.set({ ...extrato, itens: [] }); f.detectChanges(); expect(f.nativeElement.textContent).toContain('Nenhum item');
  });
  it('protege a rota de extrato', async () => {
    const r = routes.find(r => r.path === 'comandas/:numero/extrato')!;
    expect(r.canActivate).toEqual([authGuard,roleGuard]);
    expect(r.data!['perfis']).toEqual(['ROLE_ADMIN','ROLE_GERENTE','ROLE_CAIXA','ROLE_BALANCA']);
    expect(await (r.loadComponent as () => Promise<unknown>)()).toBe(ComandaExtratoComponent);
  });
});
describe('API de itens e extrato', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] }));
  afterEach(() => TestBed.inject(HttpTestingController).verify());
  it('consulta, adiciona e cancela com contratos esperados', () => {
    const api = TestBed.inject(ComandaExtratoService), http = TestBed.inject(HttpTestingController);
    const base = environment.apiUrl + '/comandas/98';
    api.obter(98).subscribe(); http.expectOne(base + '/extrato').flush(extrato);
    const p = { codigoBarras: '123', quantidade: 2, chaveIdempotencia: 'uuid' };
    api.adicionar(98,p).subscribe(); const post = http.expectOne(base + '/itens/unitarios');
    expect(post.request.method).toBe('POST'); expect(post.request.body).toEqual(p); post.flush(extrato);
    api.cancelar(98,1,'Erro').subscribe(); const patch = http.expectOne(base + '/itens/1/cancelar');
    expect(patch.request.method).toBe('PATCH'); expect(patch.request.body).toEqual({ justificativa: 'Erro' }); patch.flush(extrato);
  });
});
