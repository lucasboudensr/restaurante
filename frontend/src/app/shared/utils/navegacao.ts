import { Perfil } from '../../core/models/usuario.model';
import { NomeIcone } from '../components/icone.component';

export type GrupoNavegacao = 'Atendimento' | 'Gestão';
export interface Acesso {
  rota: string; titulo: string; menu: string; descricao: string;
  grupo: GrupoNavegacao; icone: NomeIcone; perfis: Perfil[];
}

const TODOS: Perfil[] = ['ROLE_ADMIN', 'ROLE_GERENTE', 'ROLE_CAIXA', 'ROLE_BALANCA'];
const GERENCIA: Perfil[] = ['ROLE_ADMIN', 'ROLE_GERENTE'];

export const GRUPOS: GrupoNavegacao[] = ['Atendimento', 'Gestão'];

/** Fonte única do menu lateral e da tela inicial. A autorização efetiva continua nos guards e no backend. */
export const ACESSOS: Acesso[] = [
  { rota: '/caixa', titulo: 'Frente de caixa', menu: 'Caixa', icone: 'caixa', grupo: 'Atendimento', perfis: ['ROLE_CAIXA'],
    descricao: 'Finalize comandas, registre pagamentos e confira o troco.' },
  { rota: '/pesagem', titulo: 'Registrar pesagem', menu: 'Pesagem', icone: 'pesagem', grupo: 'Atendimento', perfis: TODOS,
    descricao: 'Lance refeições por peso e consulte o preço vigente.' },
  { rota: '/comandas', titulo: 'Comandas e consumo', menu: 'Comandas', icone: 'comandas', grupo: 'Atendimento', perfis: TODOS,
    descricao: 'Consulte estados, extratos, produtos unitários e cancelamentos.' },
  { rota: '/vendas', titulo: 'Histórico de vendas', menu: 'Vendas', icone: 'vendas', grupo: 'Atendimento', perfis: [...GERENCIA, 'ROLE_CAIXA'],
    descricao: 'Consulte vendas finalizadas e emita comprovantes.' },
  { rota: '/dashboard', titulo: 'Relatórios de vendas', menu: 'Relatórios', icone: 'relatorios', grupo: 'Gestão', perfis: GERENCIA,
    descricao: 'Acompanhe indicadores e vendas por período.' },
  { rota: '/admin/estoque', titulo: 'Estoque', menu: 'Estoque', icone: 'estoque', grupo: 'Gestão', perfis: GERENCIA,
    descricao: 'Consulte saldos, registre movimentos e configure o mínimo.' },
  { rota: '/admin/produtos', titulo: 'Produtos', menu: 'Produtos', icone: 'produtos', grupo: 'Gestão', perfis: GERENCIA,
    descricao: 'Consulte, cadastre, edite e inative produtos.' },
  { rota: '/admin/produtos/consultar-codigo', titulo: 'Consultar código de barras', menu: 'Código de barras', icone: 'codigo', grupo: 'Gestão', perfis: GERENCIA,
    descricao: 'Encontre um produto ativo pelo código exato.' },
  { rota: '/admin/categorias', titulo: 'Categorias', menu: 'Categorias', icone: 'categorias', grupo: 'Gestão', perfis: GERENCIA,
    descricao: 'Consulte as categorias disponíveis no cadastro.' },
  { rota: '/admin/usuarios', titulo: 'Usuários', menu: 'Usuários', icone: 'usuarios', grupo: 'Gestão', perfis: ['ROLE_ADMIN'],
    descricao: 'Cadastre e mantenha os acessos da equipe.' },
  { rota: '/admin/parametros', titulo: 'Preço por kg', menu: 'Preço por kg', icone: 'preco', grupo: 'Gestão', perfis: ['ROLE_ADMIN'],
    descricao: 'Consulte e configure o preço da refeição.' }
];

/** Rota do menu correspondente à URL atual: vence o prefixo mais específico. */
export function rotaAtiva(url: string): string {
  const caminho = url.split(/[?#]/)[0].replace(/^\/balanca$/, '/pesagem');
  return ['/inicio', '/minha-conta', ...ACESSOS.map(a => a.rota)]
    .filter(rota => caminho === rota || caminho.startsWith(rota + '/'))
    .sort((a, b) => b.length - a.length)[0] ?? '';
}
