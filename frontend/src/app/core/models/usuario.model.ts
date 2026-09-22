export type Perfil = 'ROLE_ADMIN' | 'ROLE_GERENTE' | 'ROLE_CAIXA' | 'ROLE_BALANCA';

export interface Usuario {
  email: string;
  perfis: Perfil[];
}
