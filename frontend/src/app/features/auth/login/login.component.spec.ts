import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { LoginResponse } from '../../../core/models/login-response.model';
import { AuthService } from '../../../core/services/auth.service';
import { LoginComponent } from './login.component';

describe('LoginComponent', () => {
  let fixture: ComponentFixture<LoginComponent>;
  const resposta: LoginResponse = { token: 'jwt', tipo: 'Bearer', expiraEmSegundos: 3600 };
  const auth = { login: vi.fn(), obterRotaInicial: vi.fn(() => '/caixa') };
  const router = { navigateByUrl: vi.fn() };
  const route = { snapshot: { queryParamMap: convertToParamMap({}) } };

  beforeEach(async () => {
    vi.clearAllMocks();
    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
        { provide: AuthService, useValue: auth },
        { provide: Router, useValue: router },
        { provide: ActivatedRoute, useValue: route }
      ]
    }).compileComponents();
    fixture = TestBed.createComponent(LoginComponent);
    fixture.detectChanges();
  });

  function preencher(email: string, senha: string): void {
    const [emailInput, senhaInput] = fixture.nativeElement.querySelectorAll('input') as NodeListOf<HTMLInputElement>;
    emailInput.value = email;
    emailInput.dispatchEvent(new Event('input'));
    senhaInput.value = senha;
    senhaInput.dispatchEvent(new Event('input'));
  }

  it('deve validar campos obrigatórios e formato do e-mail', () => {
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    expect(auth.login).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('Informe o e-mail.');
    preencher('invalido', 'senha');
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Informe um e-mail válido.');
  });

  it('deve autenticar e redirecionar conforme o perfil', () => {
    auth.login.mockReturnValue(of(resposta));
    preencher('caixa@restaurante.com', 'senha');
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    expect(auth.login).toHaveBeenCalledWith({ email: 'caixa@restaurante.com', senha: 'senha' });
    expect(router.navigateByUrl).toHaveBeenCalledWith('/caixa');
  });

  it('deve retornar à rota solicitada após autenticar', () => {
    route.snapshot.queryParamMap = convertToParamMap({ retorno: '/dashboard' });
    auth.login.mockReturnValue(of(resposta));
    preencher('admin@restaurante.com', 'senha');
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    expect(router.navigateByUrl).toHaveBeenCalledWith('/dashboard');
  });

  it.each([[401, 'inválidos'], [500, 'Tente novamente']])('deve apresentar erro HTTP %i', (status, mensagem) => {
    auth.login.mockReturnValue(throwError(() => new HttpErrorResponse({ status })));
    preencher('usuario@restaurante.com', 'senha');
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain(mensagem);
  });
});
