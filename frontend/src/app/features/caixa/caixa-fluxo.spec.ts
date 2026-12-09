import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { CaixaCheckoutComponent } from './caixa-checkout.component';
import { environment } from '../../../environments/environment';
describe('US08 fluxo pela interface',()=>{
 beforeEach(()=>TestBed.configureTestingModule({imports:[CaixaCheckoutComponent],providers:[provideHttpClient(),provideHttpClientTesting()]}));
 afterEach(()=>TestBed.inject(HttpTestingController).verify());
 function abrir(){
 const fixture=TestBed.createComponent(CaixaCheckoutComponent);fixture.detectChanges();
 const http=TestBed.inject(HttpTestingController);
 (fixture.nativeElement.querySelector('button') as HTMLButtonElement).click();
 http.expectOne(environment.apiUrl+'/comandas/1/extrato').flush({comanda:{id:1,numero:1,status:'EM_USO',versao:2},itens:[{id:10,status:'ATIVO',descricao:'Refeição',valor:'30.00'}],total:'30.00'});
 fixture.detectChanges();return {fixture,http,c:fixture.componentInstance};
 }
 it('consulta, compõe pagamentos, confirma, recebe troco e libera a comanda',async()=>{
 const {fixture,http,c}=abrir();
 const adicionar=Array.from(fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>).find(b=>b.textContent?.includes('Adicionar'))!;adicionar.click();fixture.detectChanges();
 const valores=fixture.nativeElement.querySelectorAll('input[aria-label]') as NodeListOf<HTMLInputElement>;
 valores[0].value='20';valores[0].dispatchEvent(new Event('input'));valores[1].value='15';valores[1].dispatchEvent(new Event('input'));
 await fixture.whenStable();fixture.detectChanges();
 expect(c.troco).toBe(500n);expect(c.saldo).toBe(0n);
 document.dispatchEvent(new KeyboardEvent('keydown',{key:'F9',bubbles:true}));fixture.detectChanges();
 const confirmar=Array.from(fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>).find(b=>b.textContent?.includes('Confirmar /'))!;confirmar.click();
 const req=http.expectOne(environment.apiUrl+'/vendas/finalizar');expect(req.request.body.pagamentos).toHaveLength(2);expect(c.podeSair()).toBe(false);
 req.flush({id:5,troco:'5.00'});fixture.detectChanges();expect(fixture.nativeElement.textContent).toContain('Comanda livre');expect(c.podeSair()).toBe(true);
 });
 it('bloqueia insuficiência e excesso sem dinheiro e repete resposta incerta sem duplicar',()=>{
 const {c,http}=abrir();c.pagamentos=[{forma:'PIX',valor:'20'}];c.preparar();expect(c.confirmar).toBe(false);
 c.pagamentos=[{forma:'PIX',valor:'40'}];c.preparar();expect(c.confirmar).toBe(false);
 c.pagamentos=[{forma:'DINHEIRO',valor:'40'}];c.preparar();c.finalizar();const primeira=http.expectOne(environment.apiUrl+'/vendas/finalizar');const corpo=primeira.request.body;primeira.error(new ProgressEvent('error'));
 expect(c.podeSair()).toBe(false);c.finalizar();const segunda=http.expectOne(environment.apiUrl+'/vendas/finalizar');expect(segunda.request.body).toEqual(corpo);segunda.flush({id:6,troco:'10.00'});expect(c.pendente).toBeNull();
 });
});