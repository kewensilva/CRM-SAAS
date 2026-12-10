import { inject } from '@angular/core';
import { Router, Routes } from '@angular/router';

import { SessionService } from './core/auth/session.service';
import { FEATURE_FLAGS } from './core/feature-flags';

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  {
    path: 'login',
    loadComponent: () => import('./pages/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'trocar-senha',
    loadComponent: () =>
      import('./pages/trocar-senha/trocar-senha.component').then((m) => m.TrocarSenhaComponent),
  },
  {
    path: 'esqueci-senha',
    loadComponent: () =>
      import('./pages/esqueci-senha/esqueci-senha.component').then((m) => m.EsqueciSenhaComponent),
  },
  {
    path: 'redefinir-senha',
    loadComponent: () =>
      import('./pages/redefinir-senha/redefinir-senha.component').then(
        (m) => m.RedefinirSenhaComponent,
      ),
  },
  {
    path: '',
    loadComponent: () =>
      import('./layout/main-layout/main-layout.component').then((m) => m.MainLayoutComponent),
    children: [
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./pages/dashboard/dashboard.component').then((m) => m.DashboardComponent),
      },
      {
        path: 'marketing',
        loadComponent: () => import('./pages/marketing/marketing.component').then((m) => m.MarketingComponent),
      },
      {
        path: 'atividades',
        loadComponent: () =>
          import('./pages/atividades/atividades.component').then((m) => m.AtividadesComponent),
      },
      // Endereço antigo do menu "CRM" (virou Atividades).
      { path: 'crm', redirectTo: 'atividades', pathMatch: 'full' },
      {
        path: 'leads',
        loadComponent: () => import('./pages/leads/leads.component').then((m) => m.LeadsComponent),
      },
      {
        path: 'oportunidades',
        loadComponent: () =>
          import('./pages/oportunidades/oportunidades.component').then(
            (m) => m.OportunidadesComponent,
          ),
      },
      {
        path: 'empresas',
        loadComponent: () =>
          import('./pages/empresas/empresas.component').then((m) => m.EmpresasComponent),
      },
      {
        path: 'empresas/:id/web-widget',
        loadComponent: () =>
          import('./pages/empresas/tenant-web-widget/tenant-web-widget.component').then(
            (m) => m.TenantWebWidgetComponent,
          ),
      },
      {
        path: 'empresas/:id/usuarios',
        loadComponent: () =>
          import('./pages/empresas/tenant-users/tenant-users.component').then(
            (m) => m.TenantUsersComponent,
          ),
      },
      {
        path: 'relatorios',
        loadComponent: () =>
          import('./pages/relatorios/relatorios.component').then((m) => m.RelatoriosComponent),
      },
      {
        path: 'integrador',
        // Flag desligada: quem digitar a URL volta para o Painel.
        canActivate: [() => FEATURE_FLAGS.googleAdsIntegrator || inject(Router).createUrlTree(['/dashboard'])],
        loadComponent: () =>
          import('./pages/integrador/integrador.component').then((m) => m.IntegradorComponent),
      },
      {
        path: 'chamados',
        loadComponent: () =>
          import('./pages/chamados/chamados.component').then((m) => m.ChamadosComponent),
      },
      {
        path: 'configuracoes',
        loadComponent: () =>
          import('./pages/configuracoes/configuracoes.component').then(
            (m) => m.ConfiguracoesComponent,
          ),
      },
      {
        path: 'motivos-de-perda',
        // Gerente e vendedor não veem o relatório (o backend também recusa).
        canActivate: [() => inject(SessionService).profile() === 'TENANT_ADMIN' || inject(Router).createUrlTree(['/dashboard'])],
        loadComponent: () =>
          import('./pages/motivos-de-perda/motivos-de-perda.component').then((m) => m.MotivosDePerdaComponent),
      },
      {
        path: 'motivos',
        loadComponent: () =>
          import('./pages/motivos/motivos.component').then((m) => m.MotivosComponent),
      },
      {
        path: 'cadastros',
        loadComponent: () =>
          import('./pages/cadastros/cadastros.component').then((m) => m.CadastrosComponent),
      },
      {
        path: 'acessos',
        loadComponent: () =>
          import('./pages/acessos/acessos.component').then((m) => m.AcessosComponent),
      },
    ],
  },
  { path: '**', redirectTo: 'login' },
];
