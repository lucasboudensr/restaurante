import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { of, Subject, throwError } from 'rxjs';
import { BalancaComponent } from './balanca.component';
import { ComandaService } from '../../core/services/comanda.service';
import { AuthService } from '../../core/services/auth.service';

describe('Recuperação da estação de pesagem', () => {
  const api = { precoPesagem: vi.fn(), lancarPeso: vi.fn() };
  const auth = { logout: vi.fn() };
  beforeEach(() => {
    vi.resetAllMocks();
    api.precoPesagem.mockReturnValue(of({ precoKg: '59.90' }));
    TestBed.configureTestingModule({ imports: [BalancaComponent], providers: [provideRouter([]),
      { provide: ComandaService, useValue: api }, { provide: AuthService, useValue: auth }] });
  });
  function criar() {
    const fixture = TestBed.createComponent(BalancaComponent); fixture.detectChanges();
    fixture.componentInstance.numero = 42; fixture.componentInstance.peso = 500;
    return fixture;
  }
  it.each([408, 200, 503])('reutiliza o corpo e a chave quando HTTP %s não confirma o resultado', status => {
    api.lancarPeso.mockReturnValue(throwError(() => new HttpErrorResponse({ status })));
    const c = criar().componentInstance;
    c.confirmar(); const dados = c.pendente(); c.limpar(); c.confirmar();
    expect(dados).not.toBeNull(); expect(c.pendente()).toEqual(dados);
    expect(api.lancarPeso.mock.calls[0]).toEqual(api.lancarPeso.mock.calls[1]);
    expect(c.peso).toBe(500);
  });
  it('impede consultas sobrepostas de preço e libera nova consulta ao terminar', () => {
    const resposta = new Subject<{ precoKg: string }>();
    api.precoPesagem.mockReturnValue(resposta);
    const c = criar().componentInstance;
    c.carregarPreco(); c.carregarPreco();
    expect(api.precoPesagem).toHaveBeenCalledTimes(1);
    expect(c.carregandoPreco()).toBe(true);
    resposta.next({ precoKg: '59.90' }); resposta.complete();
    expect(c.carregandoPreco()).toBe(false);
    api.precoPesagem.mockReturnValue(of({ precoKg: '60.00' })); c.carregarPreco();
    expect(c.preco()).toBe('60.00');
  });
  it('encerra a sessão pelo botão Sair e retorna ao login', () => {
    const fixture = criar(); const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const botao = Array.from(fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>)
      .find(b => b.textContent?.trim() === 'Sair')!;
    botao.click(); expect(auth.logout).toHaveBeenCalledOnce(); expect(navegar).toHaveBeenCalledWith(['/login']);
  });
  it('preserva sessão enquanto aguarda resolver uma confirmação incerta', () => {
    const c = criar().componentInstance;
    api.lancarPeso.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 408 })));
    c.confirmar(); c.sair(); expect(auth.logout).not.toHaveBeenCalled();
  });
});
