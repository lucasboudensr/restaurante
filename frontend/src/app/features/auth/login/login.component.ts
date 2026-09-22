import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../../../core/services/auth.service';
import { textoObrigatorio } from '../../../core/validators/texto-obrigatorio';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss'
})
export class LoginComponent {
  private readonly formBuilder = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  protected enviando = false;
  protected mensagemErro = '';
  protected readonly formulario = this.formBuilder.nonNullable.group({
    email: ['', [textoObrigatorio, Validators.email, Validators.maxLength(150)]],
    senha: ['', [textoObrigatorio, (control: AbstractControl) => new TextEncoder().encode(control.value ?? '').length > 72 ? { maxlength: true } : null]]
  });

  protected entrar(): void {
    if (this.enviando) return;
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }
    this.enviando = true;
    this.mensagemErro = '';
    this.authService.login(this.formulario.getRawValue()).pipe(takeUntilDestroyed(this.destroyRef), finalize(() => (this.enviando = false))).subscribe({
      next: () => {
        const retorno = this.route.snapshot.queryParamMap.get('retorno');
        const destino = retorno?.startsWith('/') && !retorno.startsWith('//')
          ? retorno
          : this.authService.obterRotaInicial();
        void this.router.navigateByUrl(destino);
      },
      error: (erro: HttpErrorResponse) => {
        this.mensagemErro = erro.status === 401 ? 'E-mail ou senha inválidos.' : 'Não foi possível entrar. Tente novamente.';
      }
    });
  }
}
