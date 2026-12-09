import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HealthService } from '../../core/services/health.service';

@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-status', imports: [RouterLink],
  template: `<main class="pagina">
    <nav class="trilha" aria-label="Atalhos"><a routerLink="/inicio">Ir ao início</a><a routerLink="/login">Acessar o sistema</a></nav>
    <div class="cabecalho"><h1>Status do sistema</h1></div>
    <section class="card"><p role="status">{{ mensagem() }}</p>
      <button type="button" (click)="verificar()" [disabled]="carregando()">Verificar novamente</button></section>
  </main>`,
  styles: [`.card { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1rem; max-width: 44rem; }
    [role=status] { font-size: 1.1rem; font-weight: 600; }`]
})
export class StatusComponent {
  private readonly api = inject(HealthService);
  private readonly destroy = inject(DestroyRef);
  readonly carregando = signal(false);
  readonly mensagem = signal('');
  constructor() { this.verificar(); }
  verificar(): void {
    if (this.carregando()) return;
    this.carregando.set(true); this.mensagem.set('Verificando disponibilidade…');
    this.api.verificarBackend().pipe(takeUntilDestroyed(this.destroy)).subscribe({
      next: r => { this.carregando.set(false); this.mensagem.set(r.status === 'ok' ? 'Sistema disponível.' : 'Sistema indisponível no momento.'); },
      error: () => { this.carregando.set(false); this.mensagem.set('Não foi possível verificar a disponibilidade. Tente novamente.'); }
    });
  }
}
