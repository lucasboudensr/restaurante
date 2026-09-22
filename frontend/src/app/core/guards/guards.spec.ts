import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { authGuard } from './auth.guard';
import { roleGuard } from './role.guard';
import { AuthService } from '../services/auth.service';
import { firstValueFrom, of, throwError } from 'rxjs';

describe('guards de autenticação', () => {
  const auth = { estaAutenticado: vi.fn(), validarSessao: vi.fn(), obterRotaInicial: vi.fn() };
  const router = { createUrlTree: vi.fn((comandos: string[]) => ({ comandos }) as unknown as UrlTree) };

  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.configureTestingModule({ providers: [{ provide: AuthService, useValue: auth }, { provide: Router, useValue: router }] });
  });

  it('deve liberar sessão validada e redirecionar usuário anônimo', async () => {
    auth.estaAutenticado.mockReturnValueOnce(true).mockReturnValueOnce(false);
    auth.validarSessao.mockReturnValue(of({ email: 'caixa@teste', perfis: ['ROLE_CAIXA'] }));
    const state = { url: '/caixa' } as RouterStateSnapshot;
    const permitido = TestBed.runInInjectionContext(() => authGuard({} as ActivatedRouteSnapshot, state));
    expect(await firstValueFrom(permitido as ReturnType<typeof of>)).toBe(true);
    TestBed.runInInjectionContext(() => authGuard({} as ActivatedRouteSnapshot, state));
    expect(router.createUrlTree).toHaveBeenCalledWith(['/login'], { queryParams: { retorno: '/caixa' } });
  });

  it('deve validar perfil no backend e redirecionar perfil não autorizado', async () => {
    const route = { data: { perfis: ['ROLE_CAIXA'] } } as unknown as ActivatedRouteSnapshot;
    auth.obterRotaInicial.mockReturnValue('/dashboard');
    auth.validarSessao.mockReturnValueOnce(of({ email: 'caixa@teste', perfis: ['ROLE_CAIXA'] }))
      .mockReturnValueOnce(of({ email: 'admin@teste', perfis: ['ROLE_ADMIN'] }));
    const permitido = TestBed.runInInjectionContext(() => roleGuard(route, {} as RouterStateSnapshot));
    expect(await firstValueFrom(permitido as ReturnType<typeof of>)).toBe(true);
    const negado = TestBed.runInInjectionContext(() => roleGuard(route, {} as RouterStateSnapshot));
    await firstValueFrom(negado as ReturnType<typeof of>);
    expect(router.createUrlTree).toHaveBeenCalledWith(['/dashboard']);
  });

  it('deve redirecionar quando a validação remota falhar', async () => {
    auth.estaAutenticado.mockReturnValue(true);
    auth.validarSessao.mockReturnValue(throwError(() => new Error('inválido')));
    const resultado = TestBed.runInInjectionContext(() => authGuard(
      {} as ActivatedRouteSnapshot, { url: '/dashboard' } as RouterStateSnapshot));
    expect(await firstValueFrom(resultado as ReturnType<typeof of>)).toEqual({ comandos: ['/login'] });
  });
});
