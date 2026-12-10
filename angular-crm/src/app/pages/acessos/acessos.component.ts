import { Component } from '@angular/core';

import { AnalystTenantCardsComponent } from '../../shared/components/analyst-tenant-cards/analyst-tenant-cards.component';

@Component({
  selector: 'app-acessos',
  standalone: true,
  imports: [AnalystTenantCardsComponent],
  templateUrl: './acessos.component.html',
  styleUrl: './acessos.component.scss',
})
export class AcessosComponent {}
