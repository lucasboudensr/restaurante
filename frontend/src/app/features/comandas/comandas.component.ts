import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { Comanda, StatusComanda } from '../../core/models/comanda.model';
import { ComandaService } from '../../core/services/comanda.service';
import { AuthService } from '../../core/services/auth.service';

@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-comandas',
  imports: [FormsModule, RouterLink],
  templateUrl: './comandas.component.html',
  styleUrl: './comandas.component.scss'
})
export class ComandasComponent {
  private readonly service = inject(ComandaService);
  private readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);
  readonly inicio = this.auth.obterRotaInicial();
  readonly podeOperar = this.auth.possuiPerfil(['ROLE_ADMIN', 'ROLE_GERENTE', 'ROLE_CAIXA']);
  readonly comandas = signal<Comanda[]>([]);
  readonly carregando = signal(false);
  readonly erro = signal('');
  readonly aviso = signal('');
  readonly busca = signal('');
  readonly filtro = signal<StatusComanda | ''>('');
  readonly rotulos = { LIVRE: 'Livre', EM_USO: 'Em uso', BLOQUEADA: 'Bloqueada' };
  readonly visiveis = computed(() => this.comandas().filter(c =>
    String(c.numero).includes(this.busca().trim()) && (!this.filtro() || c.status === this.filtro())));
  constructor() { this.atualizar(); }
  atualizar(mensagem = ''): void {
    if (this.carregando()) return;
    this.carregando.set(true);
    this.erro.set('');
    this.aviso.set('');
    this.service.listar().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: comandas => {
        this.comandas.set(comandas);
        this.aviso.set(mensagem);
        this.carregando.set(false);
      },
      error: () => {
        this.comandas.set([]);
        this.erro.set('Não foi possível carregar as comandas. Tente atualizar novamente.');
        this.carregando.set(false);
      }
    });
  }
  operar(comanda: Comanda): void {
    if (!this.podeOperar || this.carregando() || comanda.status === 'EM_USO') return;
    this.carregando.set(true);
    this.erro.set('');
    this.aviso.set('');
    this.service.alterar(comanda, comanda.status === 'LIVRE' ? 'bloquear' : 'desbloquear')
      .pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.carregando.set(false);
        this.atualizar('Comanda atualizada.');
      },
      error: (error: HttpErrorResponse) => {
        this.carregando.set(false);
        if (error.status === 409) {
          this.atualizar('A comanda foi alterada ou a transição não é válida. Recarregamos o painel; confira o estado antes de tentar novamente.');
        } else {
          this.comandas.set([]);
          this.erro.set('Não foi possível alterar a comanda. Atualize o painel e tente novamente.');
        }
      }
    });
  }
}
