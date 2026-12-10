import { Component, inject } from '@angular/core';

import { DashboardService } from '../../../core/dashboard/dashboard.service';

import { AnalystTenantCardsComponent } from '../../../shared/components/analyst-tenant-cards/analyst-tenant-cards.component';
import { ClientActivityComponent } from '../../../shared/components/client-activity/client-activity.component';

// Painel inicial do Analista (logado, ainda sem empresa escolhida): as empresas dele em cards e
// a frequência de uso dos clientes dessas empresas.
@Component({
  selector: 'app-analyst-home',
  standalone: true,
  imports: [AnalystTenantCardsComponent, ClientActivityComponent],
  template: `
    <div class="analyst-home">
      <div>
        <h1 class="analyst-home__title">Suas empresas</h1>
        <p class="analyst-home__subtitle">Escolha a empresa que você quer acessar.</p>
      </div>
      <app-analyst-tenant-cards />
      <app-client-activity [load]="loadClientActivity" />
    </div>
  `,
  styles: `
    .analyst-home {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }

    .analyst-home__title {
      margin: 0 0 4px;
      font-size: 22px;
      font-weight: 700;
    }

    .analyst-home__subtitle {
      margin: 0;
      color: rgba(0, 0, 0, 0.6);
    }
  `,
})
export class AnalystHomeComponent {
  private readonly dashboardService = inject(DashboardService);

  readonly loadClientActivity = (days: number) => this.dashboardService.getAnalystClientActivity(days);
}
