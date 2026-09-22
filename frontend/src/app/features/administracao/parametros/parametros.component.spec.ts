import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { PrecoKg } from '../../../core/models/administracao.model';
import { ParametroService } from '../../../core/services/parametro.service';
import { UsuarioService } from '../../../core/services/usuario.service';
import { ParametrosComponent } from './parametros.component';

describe('ParametrosComponent', () => {
  const inicial: PrecoKg = { valor: 59.9, dataAtualizacao: '2026-09-01T12:00:00Z', usuarioAtualizacaoId: null };
  const parametros = { buscarPrecoKg: vi.fn(), atualizarPrecoKg: vi.fn() };
  const usuarios = { buscar: vi.fn() };
  let fixture: ComponentFixture<ParametrosComponent>;

  beforeEach(async () => {
    vi.resetAllMocks(); parametros.buscarPrecoKg.mockReturnValue(of(inicial)); usuarios.buscar.mockReturnValue(of({ nome: 'Administrador Teste' }));
    await TestBed.configureTestingModule({ imports: [ParametrosComponent], providers: [
      { provide: ParametroService, useValue: parametros }, { provide: UsuarioService, useValue: usuarios }
    ] }).compileComponents();
  });
  function criar() { fixture = TestBed.createComponent(ParametrosComponent); fixture.detectChanges(); }
  function digitar(valor: string) {
    const input = fixture.nativeElement.querySelector('#preco') as HTMLInputElement;
    input.value = valor; input.dispatchEvent(new Event('input')); fixture.detectChanges(); return input;
  }
  function salvar() { fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit')); fixture.detectChanges(); }

  it('deve mostrar preço inicial, máscara e auditoria do sistema no horário de Brasília', () => {
    criar();
    expect(fixture.nativeElement.textContent).toContain('R$ 59,90');
    expect(fixture.nativeElement.textContent).toContain('configuração inicial');
    expect(fixture.nativeElement.querySelector('time').textContent).toContain('09:00');
    expect(usuarios.buscar).not.toHaveBeenCalled();
    const input = fixture.nativeElement.querySelector('#preco') as HTMLInputElement;
    input.dispatchEvent(new Event('focus')); expect(input.selectionStart).toBe(0); expect(input.selectionEnd).toBe(5);
  });

  it('deve salvar decimal exato e atualizar valor, data e responsável após a resposta', () => {
    const resposta = new Subject<PrecoKg>(); parametros.atualizarPrecoKg.mockReturnValue(resposta);
    criar(); expect(digitar('6490').value).toBe('64,90'); salvar(); salvar();
    expect(parametros.atualizarPrecoKg).toHaveBeenCalledExactlyOnceWith('64.90');
    expect(fixture.nativeElement.querySelector('strong').textContent).toContain('59,90');
    expect((fixture.nativeElement.querySelector('button[type=submit]') as HTMLButtonElement).disabled).toBe(true);
    resposta.next({ valor: 64.9, dataAtualizacao: '2026-09-02T15:00:00Z', usuarioAtualizacaoId: 7 }); resposta.complete(); fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Preço salvo com sucesso');
    expect(fixture.nativeElement.querySelector('strong').textContent).toContain('64,90');
    expect(fixture.nativeElement.textContent).toContain('Administrador Teste');
    expect(usuarios.buscar).toHaveBeenCalledWith(7);
  });

  it.each(['', '0', '-100', '10000000000', 'inválido'])('deve impedir preço inválido %s', valor => {
    criar(); digitar(valor); salvar();
    expect(parametros.atualizarPrecoKg).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('Informe um preço válido');
  });

  it('deve preservar preço e auditoria quando o salvamento falhar', () => {
    parametros.atualizarPrecoKg.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 500 })));
    criar(); digitar('6990'); salvar();
    expect(fixture.nativeElement.textContent).toContain('Não foi possível salvar o preço');
    expect(fixture.nativeElement.querySelector('strong').textContent).toContain('59,90');
    expect((fixture.nativeElement.querySelector('#preco') as HTMLInputElement).value).toBe('69,90');
  });

  it('deve mostrar erro de carregamento e permitir nova tentativa', () => {
    parametros.buscarPrecoKg.mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status: 500 })));
    criar(); expect(fixture.nativeElement.querySelector('form')).toBeNull();
    fixture.nativeElement.querySelector('button').click(); fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('form')).not.toBeNull();
  });

  it('deve manter preço disponível quando não for possível consultar o responsável', () => {
    parametros.buscarPrecoKg.mockReturnValue(of({ ...inicial, usuarioAtualizacaoId: 7 }));
    usuarios.buscar.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 404 })));
    criar(); expect(fixture.nativeElement.textContent).toContain('Responsável indisponível');
    expect(fixture.nativeElement.querySelector('form')).not.toBeNull();
  });
});
