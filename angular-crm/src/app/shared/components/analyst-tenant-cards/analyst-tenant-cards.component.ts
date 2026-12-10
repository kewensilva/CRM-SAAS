import { Component, OnInit, signal } from '@angular/core';
import { Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';

import { TenantSwitchService } from '../../../core/auth/tenant-switch.service';
import { AnalystTenantAccess } from '../../../models/analyst.model';

// Cards das empresas que o Analista atende: um clique entra na base daquela empresa.
// Usado no Painel inicial do Analista (antes de escolher a empresa) e na tela Acessos.
@Component({
  selector: 'app-analyst-tenant-cards',
  standalone: true,
  imports: [MatIconModule],
  templateUrl: './analyst-tenant-cards.component.html',
  styleUrl: './analyst-tenant-cards.component.scss',
})
export class AnalystTenantCardsComponent implements OnInit {
  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);
  readonly tenants = signal<AnalystTenantAccess[]>([]);
  readonly switching = signal<string | null>(null);

  constructor(
    private readonly tenantSwitchService: TenantSwitchService,
    private readonly router: Router,
  ) {}

  ngOnInit(): void {
    this.tenantSwitchService.myTenantAccess().subscribe({
      next: (tenants) => {
        this.tenants.set([...tenants].sort((a, b) => a.tenantName.localeCompare(b.tenantName, 'pt-BR')));
        this.loading.set(false);
      },
      error: () => {
        this.errorMessage.set('Não foi possível carregar suas empresas de acesso.');
        this.loading.set(false);
      },
    });
  }

  selectTenant(tenantId: string): void {
    this.switching.set(tenantId);
    this.errorMessage.set(null);

    this.tenantSwitchService.switchTenant(tenantId).subscribe({
      next: () => this.router.navigateByUrl('/dashboard'),
      error: () => {
        this.switching.set(null);
        this.errorMessage.set('Não foi possível acessar esta empresa.');
      },
    });
  }
}
