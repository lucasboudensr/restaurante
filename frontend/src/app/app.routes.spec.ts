import { routes } from './app.routes';

describe('rotas principais', () => {
  it('deve proteger as áreas por perfil e manter o login público', () => {
    const login = routes.find(route => route.path === 'login');
    const dashboard = routes.find(route => route.path === 'dashboard');
    const caixa = routes.find(route => route.path === 'caixa');
    const balanca = routes.find(route => route.path === 'balanca');

    expect(login?.canActivate).toBeUndefined();
    expect(dashboard?.data?.['perfis']).toEqual(['ROLE_ADMIN', 'ROLE_GERENTE']);
    expect(caixa?.data?.['perfis']).toEqual(['ROLE_CAIXA']);
    expect(balanca?.data?.['perfis']).toEqual(['ROLE_BALANCA']);
    for (const rota of [dashboard, caixa, balanca]) {
      expect(rota?.canActivate).toHaveLength(2);
    }
  });

  it('deve expor administração lazy e fallback para login', () => {
    expect(routes.find(route => route.path === 'admin')?.loadChildren).toBeTypeOf('function');
    expect(routes.find(route => route.path === '**')?.redirectTo).toBe('login');
    expect(routes.find(route => route.path === '')?.redirectTo).toBe('login');
  });
});
