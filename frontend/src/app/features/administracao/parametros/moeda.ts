import { ValidatorFn } from '@angular/forms';

export function mascararMoeda(entrada: string): string {
  const texto = entrada.trim().replace(/^R\$\s*/, '');
  if (!/^[\d.,\s]*$/.test(texto)) return entrada;
  const digitos = texto.replace(/\D/g, '').replace(/^0+/, '');
  if (!digitos) return texto ? '0,00' : '';
  const centavos = digitos.padStart(3, '0');
  return `${centavos.slice(0, -2).replace(/\B(?=(\d{3})+(?!\d))/g, '.')},${centavos.slice(-2)}`;
}

export function moedaParaDecimal(moeda: string): string | null {
  if (!/^(?:\d{1,3}(?:\.\d{3})*|\d+),\d{2}$/.test(moeda)) return null;
  const decimal = moeda.replace(/\./g, '').replace(',', '.').replace(/^0+(?=\d)/, '');
  if (!/^\d{1,8}\.\d{2}$/.test(decimal) || /^0\.00$/.test(decimal)) return null;
  return decimal;
}

export function decimalParaMoeda(valor: number): string {
  const [inteiro, fracao = ''] = String(valor).split('.');
  return mascararMoeda(`${inteiro}${fracao.padEnd(2, '0')}`);
}

export const precoValido: ValidatorFn = control =>
  moedaParaDecimal(control.value as string) === null ? { precoInvalido: true } : null;

export function dataBrasilia(data: string): string {
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Sao_Paulo'
  }).format(new Date(data));
}
