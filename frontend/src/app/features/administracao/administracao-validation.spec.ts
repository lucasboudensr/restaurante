import { HttpErrorResponse } from '@angular/common/http';
import { FormControl } from '@angular/forms';
import { erroAdministracao } from './administracao-error';
import { dataBrasilia, decimalParaMoeda, mascararMoeda, moedaParaDecimal, precoValido } from './parametros/moeda';
import { senhaValida, textoObrigatorio } from './usuarios/usuario-form.validators';

describe('Validações administrativas', () => {
  it.each([
    ['', ''], ['0', '0,00'], ['1', '0,01'], ['5990', '59,90'], ['R$ 1.234,56', '1.234,56'],
    ['0005990', '59,90'], ['9999999999', '99.999.999,99'], ['-100', '-100'], ['inválido', 'inválido']
  ])('deve mascarar %s como %s', (entrada, saida) => expect(mascararMoeda(entrada)).toBe(saida));

  it.each([
    ['59,90', '59.90'], ['0,01', '0.01'], ['99.999.999,99', '99999999.99'], ['0001,00', '1.00'],
    ['0,00', null], ['-1,00', null], ['100.000.000,00', null], ['1,001', null], ['1.23,45', null], ['', null]
  ])('deve converter e validar %s sem arredondar', (entrada, esperado) => {
    expect(moedaParaDecimal(entrada)).toBe(esperado);
    expect(precoValido(new FormControl(entrada))).toEqual(esperado === null ? { precoInvalido: true } : null);
  });

  it('deve formatar valores recebidos e data no fuso explícito de Brasília', () => {
    expect(decimalParaMoeda(59.9)).toBe('59,90');
    expect(decimalParaMoeda(60)).toBe('60,00');
    expect(decimalParaMoeda(0.01)).toBe('0,01');
    expect(dataBrasilia('2026-09-01T01:30:00Z')).toContain('31/08/2026');
    expect(dataBrasilia('2026-09-01T01:30:00Z')).toContain('22:30');
  });

  it('deve rejeitar nome vazio e validar senha opcional, tamanho e bytes UTF-8', () => {
    expect(textoObrigatorio(new FormControl('  '))).toEqual({ required: true });
    expect(textoObrigatorio(new FormControl(' Nome '))).toBeNull();
    expect(senhaValida(true)(new FormControl(''))).toEqual({ required: true });
    expect(senhaValida(false)(new FormControl(''))).toBeNull();
    for (const senha of ['curta', '        ', 'á'.repeat(37), 'a'.repeat(73)]) {
      expect(senhaValida(false)(new FormControl(senha))).toEqual({ senhaInvalida: true });
    }
    for (const senha of ['Senha@123', 'a'.repeat(72), 'á'.repeat(36)]) {
      expect(senhaValida(true)(new FormControl(senha))).toBeNull();
    }
  });

  it.each([[401, 'sessão expirou'], [403, 'permissão'], [404, 'não foi encontrado'], [409, 'conflito'], [500, 'Tente novamente']])
    ('deve apresentar mensagem segura para HTTP %s', (status, mensagem) => {
      expect(erroAdministracao(new HttpErrorResponse({ status, error: 'detalhe interno' }), 'Tente novamente')).toContain(mensagem);
    });
  it('deve usar mensagem padrão em falhas desconhecidas', () => {
    expect(erroAdministracao(new Error('interno'), 'Tente novamente')).toBe('Tente novamente');
  });
});
