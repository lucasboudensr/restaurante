import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { of, Subject, throwError } from 'rxjs';
import { ComandasComponent } from './comandas.component';
import { ComandaService } from '../../core/services/comanda.service';
import { AuthService } from '../../core/services/auth.service';
import { Comanda } from '../../core/models/comanda.model';
import { routes } from '../../app.routes';
import { authGuard } from '../../core/guards/auth.guard';
import { roleGuard } from '../../core/guards/role.guard';

describe('Painel de comandas', () => {
  const livre: Comanda = { id: 1, numero: 1, status: 'LIVRE', versao: 0, dataCriacao: '2026-09-25T12:00:00Z', dataAtualizacao: '2026-09-25T12:00:00Z' };
  const bloqueada: Comanda = { ...livre, id: 2, numero: 2, status: 'BLOQUEADA' };
  const emUso: Comanda = { ...livre, id: 3, numero: 3, status: 'EM_USO' };
  const api = { listar: vi.fn(), alterar: vi.fn() };
  const auth = { possuiPerfil: vi.fn(), obterRotaInicial: () => '/caixa' };
  beforeEach(() => {
    vi.resetAllMocks();
    api.listar.mockReturnValue(of([livre, bloqueada, emUso]));
    api.alterar.mockReturnValue(of(bloqueada));
    auth.possuiPerfil.mockReturnValue(true);
    TestBed.configureTestingModule({
      imports: [ComandasComponent], providers: [provideRouter([]),
        { provide: ComandaService, useValue: api }, { provide: AuthService, useValue: auth }]
    });
  });
  function criar() {
    const fixture = TestBed.createComponent(ComandasComponent);
    fixture.detectChanges();
    return fixture;
  }
  it('exibe rótulos acessíveis, busca e filtros combinados', () => {
    const f = criar(); const c = f.componentInstance;
    expect(f.nativeElement.textContent).toContain('Em uso');
    expect(f.nativeElement.textContent).toContain('Bloqueada');
    c.busca.set('2'); expect(c.visiveis()).toEqual([bloqueada]);
    c.filtro.set('LIVRE'); expect(c.visiveis()).toEqual([]);
    c.busca.set(''); expect(c.visiveis()).toEqual([livre]);
    c.filtro.set('EM_USO'); expect(c.visiveis()).toEqual([emUso]);
    c.busca.set('99'); f.detectChanges();
    expect(f.nativeElement.textContent).toContain('Nenhuma comanda');
  });
  it('bloqueia e desbloqueia com recarga', () => {
    const c = criar().componentInstance;
    c.operar(livre); expect(api.alterar).toHaveBeenLastCalledWith(livre, 'bloquear');
    c.operar(bloqueada); expect(api.alterar).toHaveBeenLastCalledWith(bloqueada, 'desbloquear');
    expect(api.listar).toHaveBeenCalledTimes(3);
    expect(c.aviso()).toContain('atualizada');
  });
  it('impede operação de comanda em uso e duplicidade durante requisições', () => {
    const c = criar().componentInstance;
    c.operar(emUso); expect(api.alterar).not.toHaveBeenCalled();
    const pendente = new Subject<Comanda>();
    api.alterar.mockReturnValue(pendente);
    c.operar(livre); c.operar(livre); c.atualizar();
    expect(api.alterar).toHaveBeenCalledTimes(1); expect(api.listar).toHaveBeenCalledTimes(1);
    const recarga = new Subject<Comanda[]>();
    api.listar.mockReturnValue(recarga); pendente.next(bloqueada);
    expect(c.carregando()).toBe(true);
    recarga.next([bloqueada]); expect(c.carregando()).toBe(false);
  });
  it('recarrega automaticamente após conflito sem repetir a operação', () => {
    const c = criar().componentInstance;
    api.alterar.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 409 })));
    api.listar.mockReturnValue(of([{ ...livre, status: 'BLOQUEADA', versao: 1 }]));
    c.operar(livre);
    expect(c.aviso()).toContain('Recarregamos');
    expect(c.comandas()[0].versao).toBe(1);
    expect(api.alterar).toHaveBeenCalledTimes(1);
  });
  it('permite repetir consulta após falha e apresenta falha na operação', () => {
    api.listar.mockReturnValueOnce(throwError(() => new Error('falha')));
    const c = criar().componentInstance;
    expect(c.erro()).toContain('carregar'); expect(c.comandas()).toEqual([]);
    c.atualizar(); expect(c.comandas()).toHaveLength(3);
    api.alterar.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 403 })));
    c.operar(livre); expect(c.erro()).toContain('alterar'); expect(c.carregando()).toBe(false);
  });
  it('balança consulta sem botões de operação', () => {
    auth.possuiPerfil.mockReturnValue(false);
    const f = criar(); f.componentInstance.operar(livre);
    expect(api.alterar).not.toHaveBeenCalled();
    expect(f.nativeElement.querySelector('article button')).toBeNull();
  });
  it('protege rota para os quatro perfis conhecidos', async () => {
    const route = routes.find(r => r.path === 'comandas')!;
    expect(route.canActivate).toEqual([authGuard, roleGuard]);
    expect(route.data!['perfis']).toEqual(['ROLE_ADMIN', 'ROLE_GERENTE', 'ROLE_CAIXA', 'ROLE_BALANCA']);
    expect(await (route.loadComponent as () => Promise<unknown>)()).toBe(ComandasComponent);
  });
});
