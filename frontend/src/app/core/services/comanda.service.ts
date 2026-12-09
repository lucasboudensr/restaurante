import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { Comanda } from '../models/comanda.model';
import { ItemPeso } from '../models/item-peso.model';

@Injectable({ providedIn: 'root' })
export class ComandaService {
  private readonly http = inject(HttpClient);
  private readonly url = environment.apiUrl + '/comandas';
  listar() { return this.http.get<Comanda[]>(this.url); }
  buscar(id: number) { return this.http.get<Comanda>(`${this.url}/${id}`); }
  precoPesagem() { return this.http.get<{ precoKg: string }>(this.url + '/pesagem/preco-kg'); }
  lancarPeso(numero: number, pesoEmGramas: number, chaveIdempotencia: string) {
    return this.http.post<ItemPeso>(`${this.url}/${numero}/itens/peso`, { pesoEmGramas, chaveIdempotencia });
  }
  alterar(comanda: Comanda, acao: 'bloquear' | 'desbloquear') {
    return this.http.patch<Comanda>(this.url + '/' + comanda.id + '/' + acao, { versao: comanda.versao });
  }
}
