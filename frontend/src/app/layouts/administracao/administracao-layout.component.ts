import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { SessaoPainelService } from '../painel/sessao-painel.service';
import { PainelLayoutComponent } from '../painel/painel-layout.component';

@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-administracao-layout',
  imports: [RouterOutlet, PainelLayoutComponent],
  templateUrl: './administracao-layout.component.html'
})
export class AdministracaoLayoutComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly sessao = inject(SessaoPainelService);
  protected readonly grupos = this.sessao.grupos();
  protected readonly usuario = this.sessao.usuario();

  protected sair(): void {
    this.auth.logout();
    void this.router.navigate(['/login']);
  }
}
