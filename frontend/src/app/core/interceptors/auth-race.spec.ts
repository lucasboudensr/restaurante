import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { environment } from '../../../environments/environment';
import { AuthService } from '../services/auth.service';
import { authInterceptor } from './auth.interceptor';

describe('Resposta de sessão antiga', () => {
 it('não encerra login novo quando uma requisição antiga retorna 401', () => {
  sessionStorage.setItem('restaurant_auth_token', 'antigo');
  const router = { navigate: vi.fn() };
  TestBed.configureTestingModule({ providers: [provideHttpClient(withInterceptors([authInterceptor])), provideHttpClientTesting(), { provide: Router, useValue: router }] });
  const http = TestBed.inject(HttpClient); const requests = TestBed.inject(HttpTestingController); const auth = TestBed.inject(AuthService);
  http.get(environment.apiUrl + '/estoque').subscribe({ error: () => undefined });
  const antiga = requests.expectOne(environment.apiUrl + '/estoque');
  auth.login({ email: 'teste@example.invalid', senha: 'teste' }).subscribe();
  requests.expectOne(environment.apiUrl + '/auth/login').flush({ token: 'novo', tipo: 'Bearer', expiraEmSegundos: 3600 });
  antiga.flush({}, { status: 401, statusText: 'Unauthorized' });
  expect(auth.obterToken()).toBe('novo'); expect(router.navigate).not.toHaveBeenCalled(); requests.verify();
 });
});
