import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';

function token(payload: object): string {
  return `cabecalho.${btoa(JSON.stringify(payload))}.assinatura`;
}

describe('AuthService', () => {
  let service: AuthService;
  let http: HttpTestingController;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('deve autenticar e armazenar o token', () => {
    service.login({ email: 'caixa@restaurante.com', senha: 'segredo' }).subscribe();
    const request = http.expectOne(`${environment.apiUrl}/auth/login`);
    expect(request.request.method).toBe('POST');
    request.flush({ token: 'jwt', tipo: 'Bearer', expiraEmSegundos: 3600 });
    expect(service.obterToken()).toBe('jwt');
  });

  it('deve remover o token no logout', () => {
    sessionStorage.setItem('restaurant_auth_token', 'jwt');
    service.logout();
    expect(service.obterToken()).toBeNull();
  });

  it('deve aceitar token válido e extrair somente perfis conhecidos', () => {
    sessionStorage.setItem('restaurant_auth_token', token({ sub: 'admin@restaurante.com', roles: ['ROLE_ADMIN', 'INVALIDO'], exp: Math.floor(Date.now() / 1000) + 60 }));
    expect(service.estaAutenticado()).toBe(true);
    expect(service.obterUsuario()).toEqual({ email: 'admin@restaurante.com', perfis: ['ROLE_ADMIN'] });
    expect(service.possuiPerfil(['ROLE_ADMIN'])).toBe(true);
    expect(service.obterRotaInicial()).toBe('/dashboard');
  });

  it('deve remover token expirado ou malformado', () => {
    sessionStorage.setItem('restaurant_auth_token', token({ exp: 1 }));
    expect(service.estaAutenticado()).toBe(false);
    expect(service.obterToken()).toBeNull();
    sessionStorage.setItem('restaurant_auth_token', 'invalido');
    expect(service.obterUsuario()).toBeNull();
  });

  it.each([
    [['ROLE_BALANCA'], '/balanca'],
    [['ROLE_CAIXA'], '/caixa'],
    [[], '/login']
  ] as const)('deve selecionar a rota do perfil %s', (roles, rota) => {
    sessionStorage.setItem('restaurant_auth_token', token({ sub: 'usuario@restaurante.com', roles, exp: Math.floor(Date.now() / 1000) + 60 }));
    expect(service.obterRotaInicial()).toBe(rota);
  });

  it('deve validar a sessão no backend', () => {
    let email = '';
    service.validarSessao().subscribe((usuario) => (email = usuario.email));
    const request = http.expectOne(`${environment.apiUrl}/auth/me`);
    request.flush({ email: 'admin@restaurante.com', perfis: ['ROLE_ADMIN'] });
    expect(email).toBe('admin@restaurante.com');
  });
});
