import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-area',
  imports: [RouterLink],
  template: `<main class="pagina area"><h1>{{ titulo }}</h1><p>Área autenticada.</p>
    <p><a routerLink="/inicio">Início — todas as funcionalidades</a></p>
    @if (mostrarUsuarios || mostrarParametros || mostrarProdutos) {
      <nav aria-label="Administração">
        @if (mostrarUsuarios) { <a routerLink="/admin/usuarios">Gerenciar usuários</a> }
        @if (mostrarParametros) { <a routerLink="/admin/parametros">Configurar preço por kg</a> }
        @if (mostrarProdutos) { <a routerLink="/admin/produtos">Gerenciar produtos</a> }
      </nav>
    }
    <a routerLink="/comandas">Consultar comandas</a>
    <button type="button" (click)="sair()">Sair</button></main>`,
  styles: [`.area { display: grid; gap: 1rem; justify-items: start; } nav { display: flex; flex-wrap: wrap; gap: 1rem; }`]
})
export class AreaComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  protected readonly titulo = this.route.snapshot.data['titulo'] as string;
  protected readonly mostrarUsuarios = this.titulo === 'Dashboard' && this.possuiPerfil(['ROLE_ADMIN']);
  protected readonly mostrarParametros = this.mostrarUsuarios;
  protected readonly mostrarProdutos = this.titulo === 'Dashboard'
    && !this.possuiPerfil(['ROLE_ADMIN'])
    && this.possuiPerfil(['ROLE_GERENTE']);

  private possuiPerfil(perfis: Parameters<AuthService['possuiPerfil']>[0]): boolean {
    return typeof this.authService.possuiPerfil === 'function' && this.authService.possuiPerfil(perfis);
  }

  protected sair(): void {
    this.authService.logout();
    void this.router.navigate(['/login']);
  }
}
