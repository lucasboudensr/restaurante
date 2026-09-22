import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { environment } from '../../../environments/environment';
import { authInterceptor } from './auth.interceptor';

describe('authInterceptor', () => {
  it.each([['jwt', 'Bearer jwt'], [null, null]])('deve tratar token %s', (token, cabecalho) => {
    sessionStorage.clear();
    if (token) sessionStorage.setItem('restaurant_auth_token', token);
    const router = { navigate: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: Router, useValue: router }
      ]
    });
    const http = TestBed.inject(HttpClient);
    const controller = TestBed.inject(HttpTestingController);
    http.get(`${environment.apiUrl}/teste`).subscribe();
    const request = controller.expectOne(`${environment.apiUrl}/teste`);
    expect(request.request.headers.get('Authorization')).toBe(cabecalho);
    request.flush({});
    controller.verify();
  });

  it('não deve enviar token a domínio externo e deve encerrar sessão após 401 da API', () => {
    sessionStorage.setItem('restaurant_auth_token', 'jwt');
    const router = { navigate: vi.fn() };
    TestBed.configureTestingModule({ providers: [
      provideHttpClient(withInterceptors([authInterceptor])), provideHttpClientTesting(),
      { provide: Router, useValue: router }
    ] });
    const http = TestBed.inject(HttpClient);
    const controller = TestBed.inject(HttpTestingController);
    http.get('https://externo.example/dados').subscribe();
    const externa = controller.expectOne('https://externo.example/dados');
    expect(externa.request.headers.has('Authorization')).toBe(false);
    externa.flush({});
    http.get(`${environment.apiUrl}/protegido`).subscribe({ error: () => undefined });
    controller.expectOne(`${environment.apiUrl}/protegido`)
      .flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(sessionStorage.getItem('restaurant_auth_token')).toBeNull();
    expect(router.navigate).toHaveBeenCalledWith(['/login']);
  });
});
