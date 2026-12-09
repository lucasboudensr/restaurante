import { ChangeDetectionStrategy, Component, Injector, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { PainelLayoutComponent } from './layouts/painel/painel-layout.component';
import { SessaoPainelService } from './layouts/painel/sessao-painel.service';
import { MarcaComponent } from './shared/components/marca.component';

@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-root',
  imports: [RouterOutlet, PainelLayoutComponent, MarcaComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);
  protected readonly painel = signal<ReturnType<App['montarPainel']>>(null);
  /** Página aberta sem sessão, como o status, recebe apenas a assinatura da marca. */
  protected readonly publica = signal(false);

  constructor() {
    this.router.events.pipe(filter(e => e instanceof NavigationEnd), takeUntilDestroyed()).subscribe(() => {
      const area = this.router.url.split(/[/?#]/)[1];
      // Login e /admin possuem moldura própria.
      const usaMoldura = !!area && area !== 'login' && area !== 'admin';
      this.painel.set(usaMoldura ? this.montarPainel() : null);
      this.publica.set(usaMoldura && !this.painel());
    });
  }

  private montarPainel() {
    const sessao = this.injector.get(SessaoPainelService);
    return sessao.autenticado() ? { grupos: sessao.grupos(), usuario: sessao.usuario() } : null;
  }

  protected async sair(): Promise<void> {
    // Navega antes de encerrar: uma operação pendente pode recusar a saída e precisa da sessão para ser repetida.
    if (await this.router.navigate(['/login'])) this.injector.get(SessaoPainelService).encerrar();
  }
}
