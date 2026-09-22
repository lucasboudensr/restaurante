import { Perfil } from './usuario.model';

export interface UsuarioAdministrativo {
  id: number;
  nome: string;
  email: string;
  ativo: boolean;
  perfis: Perfil[];
  dataCriacao: string;
  versao?: number;
}

export interface UsuarioCadastro {
  nome: string;
  email: string;
  senha: string;
  perfis: Perfil[];
}

export type UsuarioEdicao = Omit<UsuarioCadastro, 'senha'> & { senha?: string; versao?: number };

export interface Pagina<T> {
  content: T[];
  number: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface PrecoKg {
  valor: number;
  dataAtualizacao: string;
  usuarioAtualizacaoId: number | null;
}

export const PERFIS: readonly { valor: Perfil; nome: string }[] = [
  { valor: 'ROLE_ADMIN', nome: 'Administrador' },
  { valor: 'ROLE_GERENTE', nome: 'Gerente' },
  { valor: 'ROLE_CAIXA', nome: 'Caixa' },
  { valor: 'ROLE_BALANCA', nome: 'Balança' }
];
