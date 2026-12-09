import { Routes } from '@angular/router';
import { authGuard } from '../../core/guards/auth.guard';
import { roleGuard } from '../../core/guards/role.guard';
import { AdministracaoLayoutComponent } from '../../layouts/administracao/administracao-layout.component';

export const administracaoRoutes: Routes = [{
  path: '',
  component: AdministracaoLayoutComponent,
  canActivateChild: [authGuard, roleGuard],
  children: [
    { path: 'categorias', data: { perfis: ['ROLE_ADMIN', 'ROLE_GERENTE'] },
      loadComponent: () => import('./categorias/categoria-list.component').then(c => c.CategoriaListComponent) },
    { path: 'produtos/consultar-codigo', data: { perfis: ['ROLE_ADMIN', 'ROLE_GERENTE'] },
      loadComponent: () => import('./produtos/produto-consulta.component').then(c => c.ProdutoConsultaComponent) },
    { path: 'estoque', data: { perfis: ['ROLE_ADMIN', 'ROLE_GERENTE'] },
      loadComponent: () => import('../estoque/estoque.component').then(c => c.EstoqueComponent) },
    { path: '', pathMatch: 'full', redirectTo: 'usuarios' },
    { path: 'usuarios', data: { perfis: ['ROLE_ADMIN'] },
      loadComponent: () => import('./usuarios/usuario-list.component').then(c => c.UsuarioListComponent) },
    { path: 'usuarios/novo', data: { perfis: ['ROLE_ADMIN'] },
      loadComponent: () => import('./usuarios/usuario-form.component').then(c => c.UsuarioFormComponent) },
    { path: 'usuarios/:id/editar', data: { perfis: ['ROLE_ADMIN'] },
      loadComponent: () => import('./usuarios/usuario-form.component').then(c => c.UsuarioFormComponent) },
    { path: 'parametros', data: { perfis: ['ROLE_ADMIN'] },
      loadComponent: () => import('./parametros/parametros.component').then(c => c.ParametrosComponent) },
    { path: 'produtos', data: { perfis: ['ROLE_ADMIN', 'ROLE_GERENTE'] },
      loadComponent: () => import('./produtos/produto-list.component').then(c => c.ProdutoListComponent) },
    { path: 'produtos/novo', data: { perfis: ['ROLE_ADMIN', 'ROLE_GERENTE'] },
      loadComponent: () => import('./produtos/produto-form.component').then(c => c.ProdutoFormComponent) },
    { path: 'produtos/:id/editar', data: { perfis: ['ROLE_ADMIN', 'ROLE_GERENTE'] },
      loadComponent: () => import('./produtos/produto-form.component').then(c => c.ProdutoFormComponent) }
  ]
}];
