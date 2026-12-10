import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { MatIconModule } from '@angular/material/icon';

import { AuthService } from '../../core/auth/auth.service';
import { OwnerTenantAccessService } from '../../core/auth/owner-tenant-access.service';
import { SessionService } from '../../core/auth/session.service';
import { FEATURE_FLAGS } from '../../core/feature-flags';

interface MenuItem {
  label: string;
  route: string;
  icon: string;
  // Submenu (ex.: Painel > CRM | Marketing). O item pai fica ativo em qualquer filho.
  children?: { label: string; route: string }[];
}

const TENANT_BASE_MENU_ITEMS: MenuItem[] = [
  {
    label: 'Painel',
    route: '/dashboard',
    icon: 'assets/icons/icon-line-alt.svg',
    children: [
      { label: 'CRM', route: '/dashboard' },
      { label: 'Marketing', route: '/marketing' },
    ],
  },
  { label: 'Atividades', route: '/atividades', icon: 'assets/icons/icon-calendar-add-fill.svg' },
  { label: 'Leads', route: '/leads', icon: 'assets/icons/icon-filter-alt.svg' },
  { label: 'Oportunidades', route: '/oportunidades', icon: 'assets/icons/icon-send.svg' },
  { label: 'Relatórios', route: '/relatorios', icon: 'assets/icons/icon-trophy.svg' },
  // Todos os perfis do cliente (Tenant Admin, Manager, Vendedor) abrem chamados para o
  // atendimento da CMB — mesmo escopo do authorize() de /support-tickets.
  { label: 'Chamados', route: '/chamados', icon: 'assets/icons/icon-chat.svg' },
];

// Motivos e Cadastros são administrativos — só o Tenant Admin gerencia (Manager/User
// só operam leads/negociações no dia a dia, ver permissions.md). O relatório de motivos de
// perda também: administrador, Analista e Owner dentro da base (todos entram como Tenant Admin).
const TENANT_ADMIN_ONLY_ITEMS: MenuItem[] = [
  { label: 'Motivos', route: '/motivos', icon: 'assets/icons/icon-filter-alt.svg' },
  { label: 'Motivos de perda', route: '/motivos-de-perda', icon: 'assets/icons/icon-filter-alt-fill.svg' },
  { label: 'Cadastros', route: '/cadastros', icon: 'assets/icons/icon-group.svg' },
  // Integrador de conversões RD Station / Bitrix24 → Google Ads (mesmo acesso do backend),
  // escondido enquanto a flag estiver desligada.
  ...(FEATURE_FLAGS.googleAdsIntegrator
    ? [{ label: 'Integrador Ads', route: '/integrador', icon: 'assets/icons/icon-send.svg' }]
    : []),
];

const OWNER_MENU_ITEMS: MenuItem[] = [
  { label: 'Painel', route: '/dashboard', icon: 'assets/icons/icon-line-alt.svg' },
  { label: 'Empresas', route: '/empresas', icon: 'assets/icons/icon-group.svg' },
  { label: 'Motivos', route: '/motivos', icon: 'assets/icons/icon-filter-alt.svg' },
  { label: 'Cadastros', route: '/cadastros', icon: 'assets/icons/icon-group.svg' },
];

// Só existe para o perfil Analista: escolher/trocar qual base de cliente ele está
// acessando no momento (ver core/auth/tenant-switch.service.ts).
const ACESSOS_ITEM: MenuItem = {
  label: 'Acessos',
  route: '/acessos',
  icon: 'assets/icons/icon-send.svg',
};

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, RouterOutlet, MatIconModule],
  templateUrl: './main-layout.component.html',
  styleUrl: './main-layout.component.scss',
})
export class MainLayoutComponent implements OnInit {
  readonly isCollapsed = signal(false);
  readonly isMobileMenuOpen = signal(false);
  readonly exitingTenant = signal(false);

  // URL atual (inclusive após redirecionamentos) — decide o item ativo e o do submenu.
  private readonly currentUrl = (() => {
    const router = inject(Router);

    return toSignal(
      router.events.pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        map((event) => event.urlAfterRedirects),
      ),
      { initialValue: router.url },
    );
  })();

  constructor(
    readonly session: SessionService,
    private readonly authService: AuthService,
    private readonly ownerTenantAccessService: OwnerTenantAccessService,
    private readonly router: Router,
  ) {}

  // Rede de segurança contra navegação direta/refresh: login e a própria tela de troca
  // de senha já cuidam do fluxo normal, mas se alguém digitar /dashboard na URL (ou
  // atualizar a página) com a flag ainda true, o layout principal não deve nem montar —
  // manda pra tela obrigatória antes de qualquer coisa renderizar.
  ngOnInit(): void {
    if (this.session.mustChangePassword()) {
      this.router.navigateByUrl('/trocar-senha');
    }
  }

  isActive(route: string): boolean {
    const url = this.currentUrl().split('?')[0];

    return url === route || url.startsWith(`${route}/`);
  }

  isGroupActive(item: MenuItem): boolean {
    return item.children ? item.children.some((child) => this.isActive(child.route)) : this.isActive(item.route);
  }

  toggleSidebar(): void {
    this.isCollapsed.update((collapsed) => !collapsed);
  }

  toggleMobileMenu(): void {
    this.isMobileMenuOpen.update((open) => !open);
  }

  closeMobileMenu(): void {
    this.isMobileMenuOpen.set(false);
  }

  logout(): void {
    this.authService.logout();
  }

  // Só aparece durante uma sessão iniciada pelo Owner acessando diretamente a base de um
  // cliente (ver empresas.component.ts > accessTenant) — reemite um token OWNER puro e
  // volta pra tela de gestão de tenants.
  exitTenant(): void {
    this.exitingTenant.set(true);

    this.ownerTenantAccessService.exitTenant().subscribe({
      next: () => {
        this.exitingTenant.set(false);
        this.router.navigateByUrl('/empresas');
      },
      error: () => {
        this.exitingTenant.set(false);
      },
    });
  }

  readonly menuItems = computed<MenuItem[]>(() => {
    if (this.session.isOwner()) {
      return OWNER_MENU_ITEMS;
    }

    // Analista ainda não escolheu uma base de cliente — só pode ver o seletor de acessos.
    if (this.session.isAnalystBase()) {
      return [ACESSOS_ITEM];
    }

    const profile = this.session.profile();
    const items =
      profile === 'TENANT_ADMIN' ? [...TENANT_BASE_MENU_ITEMS, ...TENANT_ADMIN_ONLY_ITEMS] : TENANT_BASE_MENU_ITEMS;

    // Analista já dentro de um tenant (trocou de contexto) opera como Tenant Admin, mas
    // ganha de volta o item pra trocar de base de cliente.
    return this.session.isAnalystSession() ? [...items, ACESSOS_ITEM] : items;
  });

  readonly settingsItem: MenuItem = {
    label: 'Configurações',
    route: '/configuracoes',
    icon: 'assets/icons/icon-setting-line.svg',
  };

  // Configurações é restrito a Tenant Admin no backend (permissions.md > Configurações:
  // Manager e User "Sem acesso") — o menu tinha ficado visível pra todo mundo, inclusive
  // vendedor (User), que via o botão mas caía em 403 ao tentar usar.
  readonly showSettings = computed<boolean>(() => this.session.profile() === 'TENANT_ADMIN');
}
