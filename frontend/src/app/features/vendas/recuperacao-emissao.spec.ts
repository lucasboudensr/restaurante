import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { HistoricoVendasComponent } from './historico-vendas.component';
import { ComprovanteComponent } from '../../shared/components/comprovante.component';
import { salvarArquivo } from '../../shared/utils/arquivo';

describe('Recuperação de histórico e emissão', () => {
 beforeEach(() => TestBed.configureTestingModule({providers:[provideHttpClient(),provideHttpClientTesting(),provideRouter([])]}));
 afterEach(() => {TestBed.inject(HttpTestingController).verify();vi.restoreAllMocks();vi.unstubAllGlobals();vi.useRealTimers();});
 it('permite repetir a primeira consulta pelo botão após falha', () => {
  const f=TestBed.createComponent(HistoricoVendasComponent);const http=TestBed.inject(HttpTestingController);
  http.expectOne(r=>r.url.endsWith('/vendas')).flush({}, {status:503,statusText:'Unavailable'});f.detectChanges();
  const botao=[...f.nativeElement.querySelectorAll('button')].find((b:any)=>b.textContent.includes('Tentar novamente')) as HTMLButtonElement;
  expect(botao).toBeTruthy();botao.click();
  http.expectOne(r=>r.url.endsWith('/vendas')).flush({content:[],totalPages:0});f.detectChanges();
  expect(f.nativeElement.textContent).toContain('Nenhuma venda disponível');
 });
 it('mantém o nome associado à venda requisitada mesmo se o input mudar', () => {
  vi.useFakeTimers();vi.stubGlobal('URL',{createObjectURL:vi.fn(()=> 'blob:teste'),revokeObjectURL:vi.fn()});
  let nome='';vi.spyOn(HTMLAnchorElement.prototype,'click').mockImplementation(function(this:HTMLAnchorElement){nome=this.download;});
  const f=TestBed.createComponent(ComprovanteComponent);f.componentRef.setInput('vendaId',1);f.componentInstance.emitir('docx');
  f.componentRef.setInput('vendaId',2);
  TestBed.inject(HttpTestingController).expectOne(r=>r.url.endsWith('/1/comprovante/docx')).flush(new Blob(['documento']));
  expect(nome).toBe('comprovante-1.docx');vi.runAllTimers();
 });
 it('baixa o PDF quando a aba reservada foi fechada antes da resposta', () => {
  vi.useFakeTimers();vi.stubGlobal('URL',{createObjectURL:vi.fn(()=> 'blob:teste'),revokeObjectURL:vi.fn()});
  const click=vi.spyOn(HTMLAnchorElement.prototype,'click').mockImplementation(()=>{});
  salvarArquivo(new Blob(['pdf']),'venda.pdf',{closed:true} as Window);
  expect(click).toHaveBeenCalledOnce();vi.runAllTimers();expect(URL.revokeObjectURL).toHaveBeenCalledOnce();
 });
});
