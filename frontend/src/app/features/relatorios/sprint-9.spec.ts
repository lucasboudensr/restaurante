import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { DashboardComponent } from './dashboard.component';
import { HistoricoVendasComponent } from '../vendas/historico-vendas.component';
import { ComprovanteComponent } from '../../shared/components/comprovante.component';
import { ComprovanteService } from '../../core/services/comprovante.service';
import { salvarArquivo } from '../../shared/utils/arquivo';
import { environment } from '../../../environments/environment';
import { routes } from '../../app.routes';
describe('US09 e US10',()=>{
 beforeEach(()=>TestBed.configureTestingModule({providers:[provideHttpClient(),provideHttpClientTesting(),provideRouter([])]}));
 afterEach(()=>{TestBed.inject(HttpTestingController).verify();vi.restoreAllMocks();vi.unstubAllGlobals();vi.useRealTimers();});
 it('valida datas e usa o mesmo período para todos os indicadores',()=>{
 const f=TestBed.createComponent(DashboardComponent);const c=f.componentInstance;const h=TestBed.inject(HttpTestingController);
 c.consultar();expect(c.erro()).toContain('período válido');c.inicio='2026-02-30';c.fim='2026-03-01';c.consultar();expect(c.dados()).toBeNull();
 c.inicio='2026-03-02';c.consultar();expect(c.erro()).toContain('período válido');
 c.inicio='2026-03-01';c.consultar();c.consultar();const r=h.expectOne(q=>q.url===environment.apiUrl+'/relatorios'&&q.params.get('inicio')==='2026-03-01'&&q.params.get('fim')==='2026-03-01');
 r.flush({inicio:c.inicio,fim:c.fim,faturamento:20,clientesAtendidos:1,quilogramasComercializados:0.2,ticketMedio:20,vendasPorDia:[{dia:c.inicio,faturamento:20,clientesAtendidos:1}],pagamentos:[{forma:'PIX',valor:20}],produtos:[{produtoId:1,descricao:'Suco',quantidade:1,valor:5}]});f.detectChanges();expect(f.nativeElement.textContent).toContain('Suco');expect(c.maxVendas(c.dados()!)).toBe(20);
 c.consultar();h.expectOne(q=>q.url.endsWith('/relatorios')).flush({inicio:c.inicio,fim:c.fim,faturamento:0,clientesAtendidos:0,quilogramasComercializados:0,ticketMedio:0,vendasPorDia:[],pagamentos:[],produtos:[]});f.detectChanges();expect(f.nativeElement.textContent).toContain('Nenhuma venda');
 c.consultar();h.expectOne(q=>q.url.endsWith('/relatorios')).flush({}, {status:403,statusText:'Forbidden'});expect(c.dados()).toBeNull();expect(c.ocupado()).toBe(false);expect(c.erro()).toContain('acesso');
 });
 it('pagina o histórico e trata erros sem manter vendas antigas',()=>{
 const c=TestBed.runInInjectionContext(()=>new HistoricoVendasComponent());const h=TestBed.inject(HttpTestingController);c.carregar(1);
 h.expectOne(q=>q.params.get('page')==='0').flush({content:[{id:1}],totalPages:2});expect(c.vendas()).toHaveLength(1);c.carregar(-1);c.carregar(1);
 h.expectOne(q=>q.params.get('page')==='1').flush({}, {status:403,statusText:'Forbidden'});expect(c.vendas()).toEqual([]);expect(c.erro()).toContain('consultar');
 });
 it('requisita arquivo como blob e rejeita identificador inválido',()=>{
 const api=TestBed.inject(ComprovanteService);const h=TestBed.inject(HttpTestingController);let erro=false;
 api.obter(0,'pdf').subscribe({error:()=>erro=true});expect(erro).toBe(true);
 api.obter(2,'docx').subscribe(blob=>expect(blob.size).toBeGreaterThan(0));const r=h.expectOne(environment.apiUrl+'/vendas/2/comprovante/docx');expect(r.request.responseType).toBe('blob');r.flush(new Blob(['docx']));
 });
 it('fecha aba PDF em erro e impede emissão duplicada',()=>{
 const janela={opener:{},close:vi.fn(),location:{href:''}};vi.spyOn(window,'open').mockReturnValue(janela as unknown as Window);
 const f=TestBed.createComponent(ComprovanteComponent);f.componentRef.setInput('vendaId',3);const c=f.componentInstance;c.emitir('pdf');c.emitir('pdf');
 TestBed.inject(HttpTestingController).expectOne(environment.apiUrl+'/vendas/3/comprovante/pdf').flush(new Blob(),{status:404,statusText:'Not Found'});
 expect(janela.close).toHaveBeenCalled();expect(c.erro()).toContain('indisponível');expect(c.ocupado()).toBe(false);
 });
 it('abre PDF, baixa DOCX e libera URLs temporárias',()=>{
 vi.useFakeTimers();vi.stubGlobal('URL', {createObjectURL:vi.fn(()=> 'blob:teste'),revokeObjectURL:vi.fn()});
 const click=vi.spyOn(HTMLAnchorElement.prototype,'click').mockImplementation(()=>{});const janela={location:{href:''},close:vi.fn()};
 salvarArquivo(new Blob(['pdf']),'venda.pdf',janela as unknown as Window);expect(janela.location.href).toBe('blob:teste');
 salvarArquivo(new Blob(['docx']),'venda.docx');expect(click).toHaveBeenCalled();
 expect(()=>salvarArquivo(new Blob(),'vazio',janela as unknown as Window)).toThrow();expect(janela.close).toHaveBeenCalled();
 vi.advanceTimersByTime(60000);expect(URL.revokeObjectURL).toHaveBeenCalledTimes(2);
 });
 it('restringe dashboard e histórico pelos perfis definidos',()=>{
 expect(routes.find(r=>r.path==='dashboard')?.data?.['perfis']).toEqual(['ROLE_ADMIN','ROLE_GERENTE']);
 expect(routes.find(r=>r.path==='vendas')?.data?.['perfis']).toEqual(['ROLE_ADMIN','ROLE_GERENTE','ROLE_CAIXA']);
 });
});
