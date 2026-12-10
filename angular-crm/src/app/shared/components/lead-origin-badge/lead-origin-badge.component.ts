import { Component, computed, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';

import { Lead } from '../../../models/lead.model';

type LeadOriginIcon = 'instagram' | 'facebook' | 'meta' | 'site' | 'manual';

// Selo de origem do lead: Instagram e Facebook com os ícones oficiais (pela plataforma/UTM),
// Meta sem plataforma, site (globo) e cadastro manual. Usado no quadro de Leads e na lista de
// Oportunidades. A plataforma vem antes da Origem: um lead do site com utmSource=instagram veio
// do Instagram, não é só "alguém no site".
@Component({
  selector: 'app-lead-origin-badge',
  standalone: true,
  imports: [MatIconModule, MatTooltipModule],
  templateUrl: './lead-origin-badge.component.html',
  styleUrl: './lead-origin-badge.component.scss',
})
export class LeadOriginBadgeComponent {
  readonly lead = input.required<Lead>();

  readonly info = computed<{ kind: LeadOriginIcon; label: string }>(() => {
    const lead = this.lead();
    const platform = lead.utmSource?.toLowerCase();

    if (platform === 'instagram') {
      return { kind: 'instagram', label: 'Instagram' };
    }
    if (platform === 'facebook') {
      return { kind: 'facebook', label: 'Facebook' };
    }
    if (lead.source === 'Meta') {
      return { kind: 'meta', label: 'Facebook / Instagram' };
    }
    if (lead.source === 'Site') {
      return { kind: 'site', label: 'Site' };
    }
    return { kind: 'manual', label: 'Cadastro manual' };
  });
}
