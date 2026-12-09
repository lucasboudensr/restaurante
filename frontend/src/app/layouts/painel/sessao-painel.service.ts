import { Injectable, inject } from '@angular/core';
import { Usuario } from '../../core/models/usuario.model';
import { AuthService } from '../../core/services/auth.service';
import { ACESSOS, Acesso, GRUPOS, GrupoNavegacao } from '../../shared/utils/navegacao';

/** Traduz a sessão atual nos itens exibidos pelo painel. */
@Injectable({ providedIn: 'root' })
export class SessaoPainelService {
  private readonly auth = inject(AuthService);

  grupos(): { nome: GrupoNavegacao; acessos: Acesso[] }[] {
    return GRUPOS
      .map(nome => ({ nome, acessos: ACESSOS.filter(a => a.grupo === nome && this.auth.possuiPerfil?.(a.perfis)) }))
      .filter(grupo => grupo.acessos.length > 0);
  }

  usuario(): Usuario | null { return this.auth.obterUsuario?.() ?? null; }
  autenticado(): boolean { return this.auth.estaAutenticado(); }
  encerrar(): void { this.auth.logout(); }
}
