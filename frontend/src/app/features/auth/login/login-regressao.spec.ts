import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, Router } from '@angular/router';
import { Subject } from 'rxjs';
import { LoginComponent } from './login.component';
import { AuthService } from '../../../core/services/auth.service';
import { LoginResponse } from '../../../core/models/login-response.model';

describe('Regressões do login', () => {
 const resposta = new Subject<LoginResponse>();
 const auth = { login: vi.fn(), obterRotaInicial: () => '/dashboard' };
 beforeEach(() => {
  vi.clearAllMocks(); auth.login.mockReturnValue(resposta);
  TestBed.configureTestingModule({ imports: [LoginComponent], providers: [
   { provide: AuthService, useValue: auth }, { provide: Router, useValue: { navigateByUrl: vi.fn() } },
   { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap({}) } } }
  ] });
 });
 function abrir(senha = 'teste') {
  const f = TestBed.createComponent(LoginComponent); f.detectChanges();
  const campos = f.nativeElement.querySelectorAll('input');
  campos[0].value = 'operador@example.invalid'; campos[0].dispatchEvent(new Event('input'));
  campos[1].value = senha; campos[1].dispatchEvent(new Event('input')); return f;
 }
 it('bloqueia submit duplicado e cancela assinatura ao sair da tela', () => {
  const f = abrir(); const form = f.nativeElement.querySelector('form');
  form.dispatchEvent(new Event('submit')); form.dispatchEvent(new Event('submit'));
  expect(auth.login).toHaveBeenCalledTimes(1); expect(resposta.observed).toBe(true);
  f.destroy(); expect(resposta.observed).toBe(false);
 });
 it('valida limite de senha em bytes UTF-8', () => {
  const f = abrir('é'.repeat(37)); f.nativeElement.querySelector('form').dispatchEvent(new Event('submit')); f.detectChanges();
  expect(auth.login).not.toHaveBeenCalled(); expect(f.nativeElement.textContent).toContain('72 bytes');
 });
});
