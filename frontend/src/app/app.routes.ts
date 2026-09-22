import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';
import { AreaComponent } from './shared/components/area/area.component';

export const routes: Routes = [
  { path: 'admin', loadChildren: () => import('./features/administracao/administracao.routes').then(r => r.administracaoRoutes) },
  { path: 'login', loadComponent: () => import('./features/auth/login/login.component').then((c) => c.LoginComponent) },
  { path: 'balanca', component: AreaComponent, canActivate: [authGuard, roleGuard], data: { perfis: ['ROLE_BALANCA'], titulo: 'Balança' } },
  { path: 'caixa', component: AreaComponent, canActivate: [authGuard, roleGuard], data: { perfis: ['ROLE_CAIXA'], titulo: 'Caixa' } },
  { path: 'dashboard', component: AreaComponent, canActivate: [authGuard, roleGuard], data: { perfis: ['ROLE_ADMIN', 'ROLE_GERENTE'], titulo: 'Dashboard' } },
  { path: '', pathMatch: 'full', redirectTo: 'login' },
  { path: '**', redirectTo: 'login' }
];
