import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter } from 'rxjs';
import { Usuario } from '../../core/models/usuario.model';
import { IconeComponent } from '../../shared/components/icone.component';
import { MarcaComponent } from '../../shared/components/marca.component';
import { Acesso, GrupoNavegacao, rotaAtiva } from '../../shared/utils/navegacao';

/** Moldura comum das áreas autenticadas. O conteúdo projetado nunca é recriado ao ligar ou desligar o menu. */
@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-painel-layout',
  imports: [RouterLink, IconeComponent, MarcaComponent],
  templateUrl: './painel-layout.component.html',
  styleUrl: './painel-layout.component.scss'
})
export class PainelLayoutComponent {
  private readonly router = inject(Router);
  readonly ativo = input(true);
  readonly grupos = input<{ nome: GrupoNavegacao; acessos: Acesso[] }[]>([]);
  readonly usuario = input<Usuario | null>(null);
  readonly sair = output<void>();
  protected readonly aberto = signal(false);
  protected readonly atual = signal(rotaAtiva(this.router.url));

  constructor() {
    this.router.events.pipe(filter(e => e instanceof NavigationEnd), takeUntilDestroyed()).subscribe(() => {
      this.atual.set(rotaAtiva(this.router.url));
      this.aberto.set(false);
    });
  }

  protected pular(evento: Event, conteudo: HTMLElement): void {
    // Com <base href="/">, uma âncora comum trocaria a rota atual.
    evento.preventDefault();
    conteudo.focus();
  }
}
