import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';
import { Pagina, UsuarioAdministrativo, UsuarioCadastro, UsuarioEdicao } from '../models/administracao.model';

@Injectable({ providedIn: 'root' })
export class UsuarioService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/usuarios`;

  listar(filtro = '', page = 0, size = 20) {
    return this.http.get<Pagina<UsuarioAdministrativo>>(this.url, { params: { filtro, page, size } });
  }

  buscar(id: number) { return this.http.get<UsuarioAdministrativo>(`${this.url}/${id}`); }
  criar(usuario: UsuarioCadastro) { return this.http.post<UsuarioAdministrativo>(this.url, usuario); }
  atualizar(id: number, usuario: UsuarioEdicao) {
    return this.http.put<UsuarioAdministrativo>(`${this.url}/${id}`, usuario);
  }
  alterarAtivo(id: number, ativo: boolean, versao?: number) {
    return this.http.patch<UsuarioAdministrativo>(`${this.url}/${id}/ativo`, { ativo, ...(versao === undefined ? {} : { versao }) });
  }
}
