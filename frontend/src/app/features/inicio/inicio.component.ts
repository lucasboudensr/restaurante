import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SessaoPainelService } from '../../layouts/painel/sessao-painel.service';
import { IconeComponent } from '../../shared/components/icone.component';

@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-inicio',
  imports: [RouterLink, IconeComponent],
  template: `<main class="pagina">
    <div class="cabecalho"><div><h1>Início</h1><p class="descricao">Escolha uma operação do restaurante.</p></div></div>
    <nav aria-label="Funcionalidades disponíveis">
      @for (grupo of grupos; track grupo.nome) {
        <h2>{{ grupo.nome }}</h2>
        <div class="grade" [class.principal]="grupo.nome === 'Atendimento'">
          @for (acesso of grupo.acessos; track acesso.rota) {
            <a [routerLink]="acesso.rota"><app-icone [nome]="acesso.icone" /><strong>{{ acesso.titulo }}</strong><span>{{ acesso.descricao }}</span></a>
          }
        </div>
      }
      <h2>Sistema</h2>
      <div class="grade">
        <a routerLink="/minha-conta"><app-icone nome="sessao" /><strong>Minha sessão</strong><span>Consulte o usuário autenticado e seus perfis.</span></a>
        <a routerLink="/status"><app-icone nome="status" /><strong>Status do sistema</strong><span>Verifique a disponibilidade do serviço.</span></a>
      </div>
    </nav>
  </main>`,
  styles: [`h2 { margin: 2rem 0 .9rem; } h2:first-child { margin-top: 0; }
    .grade { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 17rem), 1fr)); gap: .9rem; }
    a { display: grid; grid-template-columns: auto 1fr; gap: .2rem .9rem; align-content: start; padding: 1.1rem; border: 1px solid var(--inox-200);
      border-radius: var(--raio-grande); background: var(--inox-0); color: var(--inox-900); text-decoration: none; transition: border-color .12s, background-color .12s; }
    a:hover { border-color: var(--beterraba-600); background: var(--beterraba-50); color: var(--inox-900); }
    app-icone { grid-row: span 2; font-size: 1.2rem; color: var(--beterraba-700); }
    strong { font-weight: 680; } span { color: var(--inox-600); font-size: .875rem; }
    .principal a { padding: 1.4rem 1.25rem; border-color: transparent; background: var(--beterraba-100); }
    .principal a:hover { border-color: var(--beterraba-600); }
    .principal app-icone { font-size: 1.6rem; } .principal strong { font-size: 1.1rem; } .principal span { color: var(--beterraba-800); }`]
})
export class InicioComponent {
  readonly grupos = inject(SessaoPainelService).grupos();
}
