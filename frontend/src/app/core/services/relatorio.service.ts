import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
export interface Relatorio {
 inicio:string;fim:string;faturamento:number;clientesAtendidos:number;quilogramasComercializados:number;ticketMedio:number;
 vendasPorDia:{dia:string;faturamento:number;clientesAtendidos:number}[];
 pagamentos:{forma:string;valor:number}[];
 produtos:{produtoId:number;descricao:string;quantidade:number;valor:number}[];
}
@Injectable({providedIn:'root'})
export class RelatorioService {
 private http=inject(HttpClient);
 obter(inicio:string,fim:string){return this.http.get<Relatorio>(`${environment.apiUrl}/relatorios`,{params:{inicio,fim}});}
}
