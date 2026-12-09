import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { throwError } from 'rxjs';
import { environment } from '../../../environments/environment';

@Injectable({providedIn:'root'})
export class ComprovanteService {
  private http = inject(HttpClient);
  obter(id:number, formato:'pdf'|'docx') {
    if (!Number.isSafeInteger(id) || id <= 0) return throwError(() => new Error('Venda inválida.'));
    return this.http.get(`${environment.apiUrl}/vendas/${id}/comprovante/${formato}`, {responseType:'blob'});
  }
}
