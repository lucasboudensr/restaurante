import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../../../core/services/auth.service';
import { Usuario } from '../../../core/models/usuario.model';

@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-minha-conta', imports: [RouterLink],
  template: `<main class="pagina">
    <nav class="trilha" aria-label="Atalhos"><a routerLink="/inicio">← Voltar ao início</a></nav>
    <div class="cabecalho"><h1>Minha sessão</h1></div>
    @if (carregando()) { <p class="estado" role="status">Consultando sessão…</p> }
    @if (erro()) { <p class="aviso erro" role="alert">{{ erro() }}</p> }
    @if (usuario(); as u) {
      <dl class="card"><dt>E-mail</dt><dd>{{ u.email }}</dd><dt>Perfis de acesso</dt>
        @for (perfil of u.perfis; track perfil) { <dd>{{ rotulos[perfil] }}</dd> }
      </dl>
    }
    <div class="acoes"><button type="button" (click)="carregar()" [disabled]="carregando()">Atualizar sessão</button>
      <button type="button" (click)="sair()">Sair</button></div>
  </main>`,
  styles: [`dl { max-width: 44rem; margin: 0 0 1.25rem; } dt { color: var(--inox-600); font-size: .875rem; } dt:not(:first-child) { margin-top: 1rem; }
    dd { margin: .15rem 0 0; font-weight: 600; overflow-wrap: anywhere; }`]
})
export class MinhaContaComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroy = inject(DestroyRef);
  readonly usuario = signal<Usuario | null>(null);
  readonly carregando = signal(false);
  readonly erro = signal('');
  readonly rotulos = { ROLE_ADMIN: 'Administrador', ROLE_GERENTE: 'Gerente', ROLE_CAIXA: 'Caixa', ROLE_BALANCA: 'Balança' };
  constructor() { this.carregar(); }
  carregar(): void {
    if (this.carregando()) return;
    this.carregando.set(true); this.erro.set(''); this.usuario.set(null);
    this.auth.validarSessao().pipe(takeUntilDestroyed(this.destroy)).subscribe({
      next: u => { this.usuario.set(u); this.carregando.set(false); },
      error: () => { this.erro.set('Não foi possível consultar sua sessão. Tente novamente.'); this.carregando.set(false); }
    });
  }
  sair(): void { this.auth.logout(); void this.router.navigate(['/login']); }
}
