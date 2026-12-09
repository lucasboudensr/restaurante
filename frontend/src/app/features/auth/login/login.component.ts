import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../../../core/services/auth.service';
import { textoObrigatorio } from '../../../core/validators/texto-obrigatorio';
import { MarcaComponent } from '../../../shared/components/marca.component';

@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink, MarcaComponent],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss'
})
export class LoginComponent {
  private readonly formBuilder = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly enviando = signal(false);
  protected readonly mensagemErro = signal('');
  protected readonly formulario = this.formBuilder.nonNullable.group({
    email: ['', [textoObrigatorio, Validators.email, Validators.maxLength(150)]],
    senha: ['', [textoObrigatorio, (control: AbstractControl) => new TextEncoder().encode(control.value ?? '').length > 72 ? { maxlength: true } : null]]
  });

  protected entrar(): void {
    if (this.enviando()) return;
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }
    this.enviando.set(true);
    this.mensagemErro.set('');
    this.authService.login(this.formulario.getRawValue()).pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.enviando.set(false))).subscribe({
      next: () => {
        const retorno = this.route.snapshot.queryParamMap.get('retorno');
        const destino = retorno?.startsWith('/') && !retorno.startsWith('//')
          ? retorno
          : this.authService.obterRotaInicial();
        void this.router.navigateByUrl(destino);
      },
      error: (erro: HttpErrorResponse) => {
        this.mensagemErro.set(erro.status === 401 ? 'E-mail ou senha inválidos.' : 'Não foi possível entrar. Tente novamente.');
      }
    });
  }
}
