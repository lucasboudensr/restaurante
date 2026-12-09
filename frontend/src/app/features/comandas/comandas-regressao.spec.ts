import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { of, Subject, throwError } from 'rxjs';
import { ComandasComponent } from './comandas.component';
import { ComandaService } from '../../core/services/comanda.service';
import { AuthService } from '../../core/services/auth.service';
import { Comanda } from '../../core/models/comanda.model';

describe('Regressões de atualização das comandas', () => {
  const livre: Comanda = { id: 1, numero: 1, status: 'LIVRE', versao: 0,
    dataCriacao: '2026-09-25T12:00:00Z', dataAtualizacao: '2026-09-25T12:00:00Z' };
  const api = { listar: vi.fn(), alterar: vi.fn() };
  beforeEach(() => {
    vi.resetAllMocks();
    api.listar.mockReturnValue(of([livre]));
    api.alterar.mockReturnValue(of({ ...livre, status: 'BLOQUEADA', versao: 1 }));
    TestBed.configureTestingModule({ imports: [ComandasComponent], providers: [
      provideRouter([]), { provide: ComandaService, useValue: api },
      { provide: AuthService, useValue: { possuiPerfil: () => true, obterRotaInicial: () => '/caixa' } }
    ] });
  });
  it('só anuncia recarga após receber a consulta e não anuncia sucesso se ela falhar', () => {
    const c = TestBed.createComponent(ComandasComponent).componentInstance;
    const recarga = new Subject<Comanda[]>();
    api.listar.mockReturnValue(recarga);
    api.alterar.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 409 })));
    c.operar(livre);
    expect(c.aviso()).toBe('');
    expect(c.carregando()).toBe(true);
    recarga.error(new Error('offline'));
    expect(c.aviso()).toBe('');
    expect(c.erro()).toContain('carregar');
    expect(c.comandas()).toEqual([]);
  });
  it('limpa mensagem antiga quando uma atualização manual falha', () => {
    const c = TestBed.createComponent(ComandasComponent).componentInstance;
    c.operar(livre);
    expect(c.aviso()).toContain('atualizada');
    api.listar.mockReturnValue(throwError(() => new Error('offline')));
    c.atualizar();
    expect(c.aviso()).toBe('');
    expect(c.erro()).toContain('carregar');
  });
  it('retira os botões com versões antigas após resposta incerta de alteração', () => {
    const f = TestBed.createComponent(ComandasComponent);
    api.alterar.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 0 })));
    f.componentInstance.operar(livre);
    f.detectChanges();
    expect(f.nativeElement.querySelector('article button')).toBeNull();
    expect(f.componentInstance.erro()).toContain('Atualize');
    f.componentInstance.atualizar();
    expect(f.componentInstance.comandas()).toEqual([livre]);
  });
  it('cancela a consulta ao sair da tela', () => {
    const pendente = new Subject<Comanda[]>();
    api.listar.mockReturnValue(pendente);
    const f = TestBed.createComponent(ComandasComponent);
    f.destroy();
    pendente.next([livre]);
    expect(f.componentInstance.comandas()).toEqual([]);
    expect(pendente.observed).toBe(false);
  });
  it('não dispara recarga ao receber uma alteração depois de sair da tela', () => {
    const pendente = new Subject<Comanda>();
    api.alterar.mockReturnValue(pendente);
    const f = TestBed.createComponent(ComandasComponent);
    f.componentInstance.operar(livre);
    f.destroy();
    pendente.next(livre);
    expect(api.listar).toHaveBeenCalledTimes(1);
    expect(pendente.observed).toBe(false);
  });
});
