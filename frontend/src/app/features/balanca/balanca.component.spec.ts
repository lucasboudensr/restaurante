import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { of, Subject, throwError } from 'rxjs';
import { BalancaComponent } from './balanca.component';
import { ComandaService } from '../../core/services/comanda.service';
import { routes } from '../../app.routes';
import { authGuard } from '../../core/guards/auth.guard';
import { roleGuard } from '../../core/guards/role.guard';

describe('Estação de pesagem', () => {
  const api = { precoPesagem: vi.fn(), lancarPeso: vi.fn() };
  const item = { id: 1, numeroComanda: 42, pesoEmGramas: 500, precoKg: '59.90', valor: '29.95', tipo: 'PESO' };
  beforeEach(() => {
    vi.resetAllMocks();
    api.precoPesagem.mockReturnValue(of({ precoKg: '59.90' }));
    api.lancarPeso.mockReturnValue(of(item));
    TestBed.configureTestingModule({ imports: [BalancaComponent], providers: [provideRouter([]), { provide: ComandaService, useValue: api }] });
  });
  function criar() {
    const fixture = TestBed.createComponent(BalancaComponent);
    fixture.detectChanges();
    return fixture;
  }
  it('calcula prévia exata com HALF_UP e rejeita pesos inválidos', () => {
    const c = criar().componentInstance;
    for (const peso of [null, 0, -1, 1.5, 2147483648]) {
      c.peso = peso; expect(c.previa()).toBe('—');
      c.confirmar(); expect(api.lancarPeso).not.toHaveBeenCalled();
    }
    c.preco.set('5.00'); c.peso = 1; expect(c.previa()).toBe('0,01');
    c.preco.set('59.90'); c.peso = 333; expect(c.previa()).toBe('19,95');
    c.peso = 500; expect(c.previa()).toBe('29,95');
  });
  it('confirma sem navegar e limpa peso com foco para novo lançamento', () => {
    const f = criar(); const c = f.componentInstance;
    c.numero = 42; c.peso = 500; c.confirmar(); f.detectChanges();
    expect(api.lancarPeso).toHaveBeenCalledWith(42, 500, expect.any(String));
    expect(c.confirmacao()).toContain('29,95'); expect(c.peso).toBeNull(); expect(c.numero).toBe(42);
    expect(document.activeElement).toBe(f.nativeElement.querySelector('#peso'));
    c.peso = 600; c.confirmar();
    expect(api.lancarPeso.mock.calls[0][2]).not.toBe(api.lancarPeso.mock.calls[1][2]);
  });
  it('impede envio duplo e preserva corpo e chave após resposta incerta', () => {
    const c = criar().componentInstance;
    const requisicao = new Subject<typeof item>(); api.lancarPeso.mockReturnValue(requisicao);
    c.numero = 42; c.peso = 500; c.confirmar(); c.confirmar(); c.limpar();
    expect(api.lancarPeso).toHaveBeenCalledTimes(1);
    requisicao.error(new HttpErrorResponse({ status: 0 }));
    expect(c.erro()).toContain('sem duplicar'); c.limpar(); expect(c.peso).toBe(500);
    api.lancarPeso.mockReturnValue(of(item)); c.confirmar();
    expect(api.lancarPeso.mock.calls[1]).toEqual(api.lancarPeso.mock.calls[0]);
  });
  it.each([409, 404, 403])('exibe erro HTTP %s e permite corrigir', status => {
    const c = criar().componentInstance;
    api.lancarPeso.mockReturnValue(throwError(() => new HttpErrorResponse({ status })));
    c.numero = 42; c.peso = 500; c.confirmar();
    expect(c.erro()).not.toBe(''); expect(c.enviando()).toBe(false); expect(c.pendente()).toBeNull();
  });
  it('permite recuperar preço e usa atalhos', () => {
    api.precoPesagem.mockReturnValueOnce(throwError(() => new Error()));
    const f = criar(); const c = f.componentInstance;
    expect(c.preco()).toBe(''); expect(c.erro()).toContain('preço');
    c.carregarPreco(); expect(c.preco()).toBe('59.90');
    c.atalho(new KeyboardEvent('keydown', { key: 'F2' }));
    expect(document.activeElement).toBe(f.nativeElement.querySelector('#numero'));
    c.peso = 123; c.atalho(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(c.peso).toBeNull(); expect(document.activeElement).toBe(f.nativeElement.querySelector('#peso'));
  });
  it('protege a rota de balança', async () => {
    const route = routes.find(r => r.path === 'balanca')!;
    expect(route.canActivate).toEqual([authGuard, roleGuard]);
    expect(route.data!['perfis']).toEqual(['ROLE_BALANCA']);
    expect(await (route.loadComponent as () => Promise<unknown>)()).toBe(BalancaComponent);
  });
});
