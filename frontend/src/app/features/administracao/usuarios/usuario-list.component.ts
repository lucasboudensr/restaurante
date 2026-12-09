import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { catchError, finalize, of, startWith, Subject, switchMap } from 'rxjs';
import { Pagina, PERFIS, UsuarioAdministrativo } from '../../../core/models/administracao.model';
import { Perfil } from '../../../core/models/usuario.model';
import { AuthService } from '../../../core/services/auth.service';
import { UsuarioService } from '../../../core/services/usuario.service';
import { erroAdministracao } from '../administracao-error';

@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-usuario-list',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './usuario-list.component.html',
  styleUrls: ['../administracao.scss', './usuario-list.component.scss']
})
export class UsuarioListComponent {
  private readonly service = inject(UsuarioService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly recarregar = new Subject<void>();
  private consulta = { filtro: '', page: 0, size: 20 };
  protected readonly formulario = inject(FormBuilder).nonNullable.group({
    filtro: ['', Validators.maxLength(150)], size: [20]
  });
  protected readonly pagina = signal<Pagina<UsuarioAdministrativo> | null>(null);
  protected readonly carregando = signal(false);
  protected readonly alterandoId = signal<number | null>(null);
  protected readonly mensagemErro = signal('');
  protected readonly mensagemSucesso = signal('');

  constructor() {
    this.recarregar.pipe(
      startWith(undefined),
      switchMap(() => {
        this.carregando.set(true);
        this.mensagemErro.set('');
        const { filtro, page, size } = this.consulta;
        return this.service.listar(filtro, page, size).pipe(
          catchError(erro => {
            this.mensagemErro.set(erroAdministracao(erro, 'Não foi possível carregar os usuários. Tente novamente.'));
            return of(null);
          }),
          finalize(() => this.carregando.set(false))
        );
      }),
      takeUntilDestroyed()
    ).subscribe(pagina => this.pagina.set(pagina));
  }

  protected filtrar(): void {
    if (this.formulario.invalid || this.alterandoId() !== null) {
      this.formulario.markAllAsTouched();
      return;
    }
    const { filtro, size } = this.formulario.getRawValue();
    this.consulta = { filtro: filtro.trim(), size, page: 0 };
    this.mensagemSucesso.set('');
    this.recarregar.next();
  }

  protected limpar(): void {
    this.formulario.controls.filtro.setValue('');
    this.filtrar();
  }

  protected mudarPagina(page: number): void {
    if (this.carregando() || this.alterandoId() !== null || page < 0 || page >= (this.pagina()?.totalPages ?? 0)) return;
    this.consulta = { ...this.consulta, page };
    this.recarregar.next();
  }

  protected tentarNovamente(): void { this.recarregar.next(); }

  protected nomePerfil(perfil: Perfil): string { return PERFIS.find(p => p.valor === perfil)!.nome; }

  protected alterarStatus(usuario: UsuarioAdministrativo): void {
    if (this.alterandoId() !== null || this.carregando()) return;
    this.alterandoId.set(usuario.id);
    this.mensagemErro.set('');
    this.mensagemSucesso.set('');
    (usuario.versao === undefined
      ? this.service.alterarAtivo(usuario.id, !usuario.ativo)
      : this.service.alterarAtivo(usuario.id, !usuario.ativo, usuario.versao)).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.alterandoId.set(null))
    ).subscribe({
      next: atualizado => {
        if (!atualizado.ativo && this.auth.obterUsuario()?.email === usuario.email) {
          this.auth.logout();
          void this.router.navigate(['/login']);
          return;
        }
        this.pagina.update(pagina => pagina && ({ ...pagina,
          content: pagina.content.map(item => item.id === atualizado.id ? atualizado : item) }));
        this.mensagemSucesso.set(`${atualizado.nome}: acesso ${atualizado.ativo ? 'ativado' : 'inativado'}.`);
      },
      error: erro => this.mensagemErro.set(erroAdministracao(erro, 'Não foi possível alterar o status. Tente novamente.'))
    });
  }
}
