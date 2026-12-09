import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { CaixaCheckoutComponent } from './caixa-checkout.component';
describe('CaixaCheckoutComponent',()=>{
 beforeEach(()=>TestBed.configureTestingModule({providers:[provideHttpClient()]}));
 it('calcula centavos sem arredondamento binário',()=>{const c=TestBed.runInInjectionContext(()=>new CaixaCheckoutComponent());expect(c.centavos('10,01')).toBe(1001n);expect(c.centavos('0.001')).toBe(-1n);});
 it('soma pagamentos e exige comanda válida',()=>{const c=TestBed.runInInjectionContext(()=>new CaixaCheckoutComponent());c.pagamentos=[{forma:'PIX',valor:'10.10'},{forma:'DINHEIRO',valor:'20.20'}];expect(c.pago).toBe(3030n);c.preparar();expect(c.confirmar).toBe(false);expect(c.mensagem()).toContain('Comanda inválida');});
});
