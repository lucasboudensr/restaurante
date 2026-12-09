import { ChangeDetectionStrategy, Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize, Subscription } from 'rxjs';
import { PERFIS, UsuarioAdministrativo } from '../../../core/models/administracao.model';
import { Perfil } from '../../../core/models/usuario.model';
import { AuthService } from '../../../core/services/auth.service';
import { UsuarioService } from '../../../core/services/usuario.service';
import { erroAdministracao } from '../administracao-error';
import { senhaValida, textoObrigatorio } from './usuario-form.validators';

@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-usuario-form',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './usuario-form.component.html',
  styleUrls: ['../administracao.scss', './usuario-form.component.scss']
})
export class UsuarioFormComponent implements OnInit {
  private readonly service = inject(UsuarioService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);
  protected readonly editando = this.route.snapshot.paramMap.has('id');
  private id = Number.NaN;
  private consulta?: Subscription;
  private gravacao?: Subscription;
  private emailOriginal = '';
  private versao?: number;
  protected readonly perfis = PERFIS;
  protected readonly carregando = signal(false);
  protected readonly pronto = signal(!this.editando);
  protected readonly salvando = signal(false);
  protected readonly mensagemErro = signal('');
  protected readonly formulario = inject(FormBuilder).nonNullable.group({
    nome: ['', [textoObrigatorio, Validators.maxLength(150)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(150)]],
    senha: ['', senhaValida(!this.editando)],
    perfis: [[] as Perfil[], Validators.required]
  });

  ngOnInit(): void {
    if (this.editando) {
      this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(params => {
        const id = params.get('id') ?? '';
        this.id = /^\d+$/.test(id) ? Number(id) : Number.NaN;
        this.carregar();
      });
    }
  }

  protected carregar(): void {
    this.gravacao?.unsubscribe();
    this.consulta?.unsubscribe();
    this.pronto.set(false);
    this.formulario.reset();
    if (!Number.isSafeInteger(this.id) || this.id <= 0) {
      this.mensagemErro.set('O usuário informado não é válido. Volte à lista e selecione um usuário.');
      return;
    }
    this.carregando.set(true);
    this.mensagemErro.set('');
    this.consulta = this.service.buscar(this.id).pipe(takeUntilDestroyed(this.destroyRef),
      finalize(() => this.carregando.set(false))).subscribe({
      next: usuario => {
        this.emailOriginal = usuario.email;
        this.versao = usuario.versao;
        this.formulario.reset({ nome: usuario.nome, email: usuario.email, senha: '', perfis: usuario.perfis });
        this.pronto.set(true);
      },
      error: erro => this.mensagemErro.set(erroAdministracao(erro, 'Não foi possível carregar o usuário. Tente novamente.'))
    });
  }

  protected alterarPerfil(perfil: Perfil, event: Event): void {
    const control = this.formulario.controls.perfis;
    const selecionado = (event.target as HTMLInputElement).checked;
    control.setValue(selecionado ? [...control.value, perfil] : control.value.filter(p => p !== perfil));
    control.markAsTouched();
  }

  protected salvar(): void {
    if (this.salvando() || !this.pronto()) return;
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }
    this.salvando.set(true);
    this.mensagemErro.set('');
    const valores = this.formulario.getRawValue();
    const dados = { ...valores, nome: valores.nome.trim(), email: valores.email.trim().toLowerCase() };
    const requisicao = this.editando
      ? this.service.atualizar(this.id, { ...dados, senha: dados.senha || undefined, ...(this.versao === undefined ? {} : { versao: this.versao }) })
      : this.service.criar(dados);
    this.gravacao = requisicao.pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.salvando.set(false))).subscribe({
      next: usuario => this.concluir(usuario),
      error: erro => this.mensagemErro.set(erroAdministracao(erro,
        'Não foi possível salvar o usuário. Confira os dados e tente novamente.',
        this.editando ? 'Os dados foram alterados por outro usuário ou o e-mail já está em uso. Recarregue o cadastro antes de tentar novamente.' : 'Este e-mail já está em uso. Informe outro e-mail.'))
    });
  }

  private concluir(usuario: UsuarioAdministrativo): void {
    this.formulario.controls.senha.reset('');
    if (this.emailOriginal === this.auth.obterUsuario()?.email
        && (usuario.email !== this.emailOriginal || !usuario.perfis.includes('ROLE_ADMIN'))) {
      this.auth.logout();
      void this.router.navigate(['/login']);
    } else {
      void this.router.navigate(['/admin/usuarios']);
    }
  }

  protected cancelar(): void { void this.router.navigate(['/admin/usuarios']); }
}
