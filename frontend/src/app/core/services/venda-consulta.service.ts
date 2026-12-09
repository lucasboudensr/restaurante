import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
export interface VendaResumo {id:number;numeroComanda:number;total:string;dataFinalizacao:string;}
@Injectable({providedIn:'root'})
export class VendaConsultaService {
 private http=inject(HttpClient);
 listar(pagina:number){return this.http.get<{content:VendaResumo[];totalPages:number}>(`${environment.apiUrl}/vendas`,{params:{page:pagina,size:20}});}
}
