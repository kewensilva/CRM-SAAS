import { Component, OnInit, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';

import { SupportEmailService, SupportEmailSettings } from '../../../core/settings/support-email.service';

const apiErrorMessage = (error: unknown, fallback: string): string =>
  (error as { error?: { message?: string } })?.error?.message ?? fallback;

// Card de Configurações com o e-mail que recebe os chamados do cliente. Só aparece para o
// Analista ou o Owner dentro da base (o backend também exige isso).
@Component({
  selector: 'app-support-email-settings',
  standalone: true,
  imports: [ReactiveFormsModule, MatButtonModule, MatFormFieldModule, MatInputModule],
  templateUrl: './support-email-settings.component.html',
  styleUrl: './support-email-settings.component.scss',
})
export class SupportEmailSettingsComponent implements OnInit {
  readonly settings = signal<SupportEmailSettings | null>(null);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);

  readonly email = new FormControl('', { nonNullable: true, validators: [Validators.email] });

  constructor(private readonly supportEmailService: SupportEmailService) {}

  ngOnInit(): void {
    this.supportEmailService.get().subscribe({
      next: (settings) => this.apply(settings),
      error: (error: unknown) => {
        this.errorMessage.set(apiErrorMessage(error, 'Não foi possível carregar o e-mail dos chamados.'));
        this.loading.set(false);
      },
    });
  }

  save(): void {
    if (this.email.invalid) {
      this.email.markAsTouched();
      return;
    }

    this.saving.set(true);
    this.errorMessage.set(null);
    this.successMessage.set(null);

    this.supportEmailService.update(this.email.value.trim() || null).subscribe({
      next: (settings) => {
        this.apply(settings);
        this.saving.set(false);
        this.successMessage.set(
          settings.supportEmail
            ? `Os chamados deste cliente agora vão só para ${settings.supportEmail}.`
            : `Sem e-mail próprio: os chamados vão para ${settings.defaultEmail}.`,
        );
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.errorMessage.set(apiErrorMessage(error, 'Não foi possível salvar o e-mail dos chamados.'));
      },
    });
  }

  private apply(settings: SupportEmailSettings): void {
    this.settings.set(settings);
    this.email.setValue(settings.supportEmail ?? '');
    this.loading.set(false);
  }
}
