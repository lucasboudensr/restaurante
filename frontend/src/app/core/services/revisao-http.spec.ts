import { CurrencyPipe } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { appConfig } from '../../app.config';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';
import { UsuarioService } from './usuario.service';

describe('Regressões de sessão e contratos HTTP', () => {
 let auth: AuthService; let http: HttpTestingController;
 beforeEach(() => {
  sessionStorage.clear();
  TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
  auth = TestBed.inject(AuthService); http = TestBed.inject(HttpTestingController);
 });
 afterEach(() => http.verify());
 it('registra locale usado em produção, sem configuração exclusiva dos testes', () => {
  expect(appConfig.providers.length).toBeGreaterThan(0);
  expect(new CurrencyPipe('en-US').transform(12.9, 'BRL', 'symbol', '1.2-2', 'pt-BR')).toBe('R$ 12,90');
 });
 it('atualiza menus e rota com os perfis revalidados no servidor', () => {
  sessionStorage.setItem('restaurant_auth_token', 'header.' + btoa(JSON.stringify({ sub: 'u@example.invalid', roles: ['ROLE_ADMIN'], exp: 9999999999 })) + '.signature');
  auth.validarSessao().subscribe(); http.expectOne(environment.apiUrl + '/auth/me').flush({ email: 'u@example.invalid', perfis: ['ROLE_CAIXA'] });
  expect(auth.possuiPerfil(['ROLE_ADMIN'])).toBe(false); expect(auth.obterRotaInicial()).toBe('/caixa');
  auth.logout(); expect(auth.obterUsuario()).toBeNull();
 });
 it('descarta revalidação tardia após novo login', () => {
  sessionStorage.setItem('restaurant_auth_token', 'antigo'); auth.validarSessao().subscribe(); const antiga = http.expectOne(environment.apiUrl + '/auth/me');
  auth.login({ email: 'novo@example.invalid', senha: 'exemplo' }).subscribe();
  http.expectOne(environment.apiUrl + '/auth/login').flush({ token: 'novo', tipo: 'Bearer', expiraEmSegundos: 3600 });
  antiga.flush({ email: 'antigo@example.invalid', perfis: ['ROLE_ADMIN'] });
  expect(auth.obterUsuario()).toBeNull(); expect(auth.obterToken()).toBe('novo');
 });
 it('envia a versão ao alterar status', () => {
  TestBed.inject(UsuarioService).alterarAtivo(7, false, 4).subscribe();
  const req = http.expectOne(environment.apiUrl + '/usuarios/7/ativo');
  expect(req.request.body).toEqual({ ativo: false, versao: 4 }); req.flush({});
 });
});
