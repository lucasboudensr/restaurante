import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Subject } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { LoginComponent } from './login.component';

describe('Atualização da tela de login', () => {
  // Sem detectChanges manual após a resposta: reproduz a detecção de mudanças da aplicação real.
  it('mostra a recusa e libera nova tentativa quando a resposta chega depois', async () => {
    const resposta = new Subject<never>();
    TestBed.configureTestingModule({ imports: [LoginComponent], providers: [provideRouter([]),
      { provide: AuthService, useValue: { login: () => resposta } }] });
    const f = TestBed.createComponent(LoginComponent); f.autoDetectChanges(); await f.whenStable();
    const el = f.nativeElement as HTMLElement;
    el.querySelectorAll('input').forEach((campo, i) => { campo.value = i ? 'senha-errada' : 'equipe@example.invalid'; campo.dispatchEvent(new Event('input')); });
    el.querySelector('form')!.dispatchEvent(new Event('submit')); await f.whenStable();
    const botao = el.querySelector('button')!; expect(botao.disabled).toBe(true);
    resposta.error(new HttpErrorResponse({ status: 401 })); await f.whenStable();
    expect(el.querySelector('[role=alert]')?.textContent).toContain('E-mail ou senha inválidos.');
    expect(botao.disabled).toBe(false); expect(botao.textContent).toContain('Entrar');
  });
});
