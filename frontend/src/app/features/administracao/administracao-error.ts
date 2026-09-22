import { HttpErrorResponse } from '@angular/common/http';

export function erroAdministracao(erro: unknown, padrao: string,
  conflito = 'Os dados estão em conflito. Atualize a página e tente novamente.'): string {
  if (!(erro instanceof HttpErrorResponse)) return padrao;
  switch (erro.status) {
    case 401: return 'Sua sessão expirou. Entre novamente.';
    case 403: return 'Você não tem permissão para administrar estes dados.';
    case 404: return 'O registro não foi encontrado. Atualize a página e tente novamente.';
    case 409: return conflito;
    default: return padrao;
  }
}
