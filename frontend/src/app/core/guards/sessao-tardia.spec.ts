import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRouteSnapshot, provideRouter, RouterStateSnapshot, UrlTree } from '@angular/router';
import { firstValueFrom, Observable } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { authGuard } from './auth.guard';
import { roleGuard } from './role.guard';
import { environment } from '../../../environments/environment';

describe('Validação tardia de outra sessão', () => {
  beforeEach(() => {
    sessionStorage.clear();
    sessionStorage.setItem('restaurant_auth_token', 'h.' + btoa(JSON.stringify({ sub: 'antigo@example.invalid', roles: ['ROLE_ADMIN'], exp: 9999999999 })) + '.s');
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
  });
  afterEach(() => { TestBed.inject(HttpTestingController).verify(); sessionStorage.clear(); });
  it.each([authGuard, roleGuard])('não libera a navegação com a resposta de uma sessão substituída', async guard => {
    const http = TestBed.inject(HttpTestingController); const auth = TestBed.inject(AuthService);
    const route = { data: { perfis: ['ROLE_ADMIN'] } } as unknown as ActivatedRouteSnapshot;
    const resultado = TestBed.runInInjectionContext(() => guard(route, { url: '/admin' } as RouterStateSnapshot));
    const resolvido = firstValueFrom(resultado as Observable<boolean | UrlTree>);
    const consultaAntiga = http.expectOne(environment.apiUrl + '/auth/me');
    auth.login({ email: 'novo@example.invalid', senha: 'exemplo' }).subscribe();
    http.expectOne(environment.apiUrl + '/auth/login').flush({ token: 'novo', tipo: 'Bearer', expiraEmSegundos: 3600 });
    consultaAntiga.flush({ email: 'antigo@example.invalid', perfis: ['ROLE_ADMIN'] });
    const destino = await resolvido;
    expect(destino).not.toBe(true); expect(destino.toString()).toContain('/login');
    expect(auth.obterToken()).toBe('novo'); expect(auth.obterUsuario()).toBeNull();
  });
});
