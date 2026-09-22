import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-administracao-layout',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './administracao-layout.component.html',
  styleUrl: './administracao-layout.component.scss'
})
export class AdministracaoLayoutComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly mostrarUsuarios = this.possuiPerfil(['ROLE_ADMIN']);
  protected readonly mostrarParametros = this.mostrarUsuarios;
  protected readonly mostrarProdutos = this.possuiPerfil(['ROLE_ADMIN', 'ROLE_GERENTE']);

  private possuiPerfil(perfis: Parameters<AuthService['possuiPerfil']>[0]): boolean {
    return typeof this.auth.possuiPerfil === 'function' && this.auth.possuiPerfil(perfis);
  }

  protected sair(): void {
    this.auth.logout();
    void this.router.navigate(['/login']);
  }
}
