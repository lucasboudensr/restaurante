import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { Comanda } from '../models/comanda.model';
import { ComandaExtrato, ItemUnitarioRequest } from '../models/comanda-extrato.model';
@Injectable({ providedIn: 'root' })
export class ComandaExtratoService {
  private readonly http = inject(HttpClient);
  private readonly url = environment.apiUrl + '/comandas';
  obter(numero: number) { return this.http.get<ComandaExtrato>(this.url + '/' + numero + '/extrato'); }
  adicionar(numero: number, request: ItemUnitarioRequest) {
    return this.http.post<ComandaExtrato>(this.url + '/' + numero + '/itens/unitarios', request);
  }
  cancelar(numero: number, itemId: number, justificativa: string) {
    return this.http.patch<ComandaExtrato>(this.url + '/' + numero + '/itens/' + itemId + '/cancelar', { justificativa });
  }
  liberar(comanda: Comanda) {
    return this.http.patch<Comanda>(this.url + '/' + comanda.id + '/liberar', { versao: comanda.versao });
  }
}
