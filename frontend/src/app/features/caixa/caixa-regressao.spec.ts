import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { CaixaCheckoutComponent } from './caixa-checkout.component';
import { environment } from '../../../environments/environment';
describe('regressões caixa',()=>{
 it('exibe a mensagem do contrato ApiError',()=>{
 TestBed.configureTestingModule({providers:[provideHttpClient(),provideHttpClientTesting()]});
 const c=TestBed.runInInjectionContext(()=>new CaixaCheckoutComponent());const http=TestBed.inject(HttpTestingController);
 c.consultar();http.expectOne(environment.apiUrl+'/comandas/1/extrato').flush({comanda:{numero:1,status:'EM_USO',versao:1},itens:[{id:1,status:'ATIVO'}],total:'10.00'});
 c.pagamentos=[{forma:'DINHEIRO',valor:'10'}];c.preparar();c.finalizar();http.expectOne(environment.apiUrl+'/vendas/finalizar').flush({mensagem:'Extrato alterado.'},{status:409,statusText:'Conflict'});
 expect(c.mensagem()).toBe('Extrato alterado.');http.verify();
 });
 beforeEach(()=>TestBed.configureTestingModule({providers:[provideHttpClient(),provideHttpClientTesting()]}));
 it('trata conflito sem corpo sem lançar exceção',()=>{
 const c=TestBed.runInInjectionContext(()=>new CaixaCheckoutComponent());const http=TestBed.inject(HttpTestingController);
 c.consultar();http.expectOne(environment.apiUrl+'/comandas/1/extrato').flush({comanda:{numero:1,status:'EM_USO',versao:1},itens:[{id:1,status:'ATIVO'}],total:'10.00'});
 c.pagamentos=[{forma:'DINHEIRO',valor:'10'}];c.preparar();c.finalizar();http.expectOne(environment.apiUrl+'/vendas/finalizar').flush(null,{status:409,statusText:'Conflict'});
 expect(c.mensagem()).toContain('Erro de finalização');expect(c.ocupado()).toBe(false);expect(c.pendente).toBeNull();http.verify();
 });
});