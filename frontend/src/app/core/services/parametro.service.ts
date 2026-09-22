import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';
import { PrecoKg } from '../models/administracao.model';

@Injectable({ providedIn: 'root' })
export class ParametroService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/parametros/preco-kg`;

  buscarPrecoKg() { return this.http.get<PrecoKg>(this.url); }

  atualizarPrecoKg(valor: string) {
    // Serializa a representacao decimal, sem calculos monetarios em ponto flutuante.
    return this.http.put<PrecoKg>(this.url, { valor });
  }
}
