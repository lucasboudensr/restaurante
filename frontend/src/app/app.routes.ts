import { Routes } from '@angular/router';
import { operacaoPendenteGuard } from './core/guards/operacao-pendente.guard';
import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';


export const routes: Routes = [
  { path: 'vendas', loadComponent: () => import('./features/vendas/historico-vendas.component').then(c => c.HistoricoVendasComponent), canActivate: [authGuard, roleGuard], data: { perfis: ['ROLE_ADMIN', 'ROLE_GERENTE', 'ROLE_CAIXA'] } },
  { path: 'inicio', loadComponent: () => import('./features/inicio/inicio.component').then(c => c.InicioComponent), canActivate: [authGuard, roleGuard], data: { perfis: ['ROLE_ADMIN', 'ROLE_GERENTE', 'ROLE_CAIXA', 'ROLE_BALANCA'] } },
  { path: 'minha-conta', loadComponent: () => import('./features/auth/minha-conta/minha-conta.component').then(c => c.MinhaContaComponent), canActivate: [authGuard, roleGuard], data: { perfis: ['ROLE_ADMIN', 'ROLE_GERENTE', 'ROLE_CAIXA', 'ROLE_BALANCA'] } },
  { path: 'status', loadComponent: () => import('./features/status/status.component').then(c => c.StatusComponent) },
  { path: 'pesagem', loadComponent: () => import('./features/balanca/balanca.component').then(c => c.BalancaComponent), canDeactivate: [operacaoPendenteGuard], runGuardsAndResolvers: 'paramsOrQueryParamsChange', canActivate: [authGuard, roleGuard], data: { perfis: ['ROLE_ADMIN', 'ROLE_GERENTE', 'ROLE_CAIXA', 'ROLE_BALANCA'], titulo: 'Pesagem' } },
  { path: 'comandas/:id/detalhes', loadComponent: () => import('./features/comandas/comanda-detalhes.component').then(c => c.ComandaDetalhesComponent), canActivate: [authGuard, roleGuard], data: { perfis: ['ROLE_ADMIN', 'ROLE_GERENTE', 'ROLE_CAIXA', 'ROLE_BALANCA'] } },
  { path: 'comandas/:numero/extrato', loadComponent: () => import('./features/comandas/comanda-extrato.component').then(c => c.ComandaExtratoComponent), canDeactivate: [operacaoPendenteGuard], runGuardsAndResolvers: 'paramsOrQueryParamsChange', canActivate: [authGuard, roleGuard], data: { perfis: ['ROLE_ADMIN', 'ROLE_GERENTE', 'ROLE_CAIXA', 'ROLE_BALANCA'] } },
  { path: 'comandas', loadComponent: () => import('./features/comandas/comandas.component').then(c => c.ComandasComponent), canActivate: [authGuard, roleGuard], data: { perfis: ['ROLE_ADMIN', 'ROLE_GERENTE', 'ROLE_CAIXA', 'ROLE_BALANCA'] } },
  { path: 'admin', loadChildren: () => import('./features/administracao/administracao.routes').then(r => r.administracaoRoutes) },
  { path: 'login', loadComponent: () => import('./features/auth/login/login.component').then((c) => c.LoginComponent) },
  { path: 'balanca', loadComponent: () => import('./features/balanca/balanca.component').then(c => c.BalancaComponent), canDeactivate: [operacaoPendenteGuard], runGuardsAndResolvers: 'paramsOrQueryParamsChange', canActivate: [authGuard, roleGuard], data: { perfis: ['ROLE_BALANCA'], titulo: 'Balança' } },
  { path: 'caixa', loadComponent: () => import('./features/caixa/caixa-checkout.component').then(c => c.CaixaCheckoutComponent), canDeactivate: [operacaoPendenteGuard], canActivate: [authGuard, roleGuard], data: { perfis: ['ROLE_CAIXA'], titulo: 'Caixa' } },
  { path: 'dashboard', loadComponent: () => import('./features/relatorios/dashboard.component').then(c => c.DashboardComponent), canActivate: [authGuard, roleGuard], data: { perfis: ['ROLE_ADMIN', 'ROLE_GERENTE'], titulo: 'Dashboard' } },
  { path: '', pathMatch: 'full', redirectTo: 'login' },
  { path: '**', redirectTo: 'login' }
];
