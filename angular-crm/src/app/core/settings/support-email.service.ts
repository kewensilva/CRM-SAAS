import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';

import { environment } from '../../../environments/environment';
import { ApiSuccessResponse } from '../../models/auth.model';

// supportEmail nulo = os chamados vão para defaultEmail (atendimento da CMB).
export interface SupportEmailSettings {
  supportEmail: string | null;
  defaultEmail: string;
}

// E-mail que recebe os chamados do cliente — só o Analista/Owner dentro da base usa.
@Injectable({ providedIn: 'root' })
export class SupportEmailService {
  constructor(private readonly http: HttpClient) {}

  get(): Observable<SupportEmailSettings> {
    return this.http
      .get<ApiSuccessResponse<SupportEmailSettings>>(`${environment.apiUrl}/settings/support-email`)
      .pipe(map((response) => response.data));
  }

  update(supportEmail: string | null): Observable<SupportEmailSettings> {
    return this.http
      .put<ApiSuccessResponse<SupportEmailSettings>>(`${environment.apiUrl}/settings/support-email`, { supportEmail })
      .pipe(map((response) => response.data));
  }
}
