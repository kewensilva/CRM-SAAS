import { Component } from '@angular/core';

import { SessionService } from '../../core/auth/session.service';
import { AnalystHomeComponent } from './analyst-home/analyst-home.component';
import { OwnerDashboardComponent } from './owner-dashboard/owner-dashboard.component';
import { TenantDashboardComponent } from './tenant-dashboard/tenant-dashboard.component';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [AnalystHomeComponent, OwnerDashboardComponent, TenantDashboardComponent],
  templateUrl: './dashboard.component.html',
})
export class DashboardComponent {
  constructor(readonly session: SessionService) {}
}
