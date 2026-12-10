import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';

import { environment } from '../../../environments/environment';
import { ApiSuccessResponse } from '../../models/auth.model';
import {
  AnalystActivitySummary,
  ClientActivitySummary,
  DashboardSummary,
  OpportunityIndicators,
  OwnerTenantCardsSummary,
  PlatformDashboardSummary,
  StageChannelTables,
} from '../../models/dashboard.model';

@Injectable({ providedIn: 'root' })
export class DashboardService {
  constructor(private readonly http: HttpClient) {}

  getSummary(): Observable<DashboardSummary> {
    return this.http
      .get<ApiSuccessResponse<DashboardSummary>>(`${environment.apiUrl}/dashboard`)
      .pipe(map((response) => response.data));
  }

  // Sem período: o backend usa os últimos 14 dias.
  getOpportunityIndicators(range: { startDate: string; endDate: string } | null): Observable<OpportunityIndicators> {
    return this.http
      .get<ApiSuccessResponse<OpportunityIndicators>>(`${environment.apiUrl}/dashboard/opportunities`, {
        params: range ?? {},
      })
      .pipe(map((response) => response.data));
  }

  getPlatformSummary(): Observable<PlatformDashboardSummary> {
    return this.http
      .get<ApiSuccessResponse<PlatformDashboardSummary>>(`${environment.apiUrl}/dashboard/owner`)
      .pipe(map((response) => response.data));
  }

  // month = "YYYY-MM".
  getOwnerTenantCards(month: string): Observable<OwnerTenantCardsSummary> {
    return this.http
      .get<ApiSuccessResponse<OwnerTenantCardsSummary>>(`${environment.apiUrl}/dashboard/owner/tenants`, {
        params: { month },
      })
      .pipe(map((response) => response.data));
  }

  // Sem empresa: soma todas as empresas ativas.
  getOwnerStageChannelTables(month: string, tenantId: string | null): Observable<StageChannelTables> {
    return this.http
      .get<ApiSuccessResponse<StageChannelTables>>(`${environment.apiUrl}/dashboard/owner/stages-channels`, {
        params: tenantId ? { month, tenantId } : { month },
      })
      .pipe(map((response) => response.data));
  }

  // Painel inicial do Analista: só as empresas dele.
  getAnalystClientActivity(days: number): Observable<ClientActivitySummary> {
    return this.http
      .get<ApiSuccessResponse<ClientActivitySummary>>(`${environment.apiUrl}/dashboard/analyst/clients`, {
        params: { days },
      })
      .pipe(map((response) => response.data));
  }

  getClientActivity(days: number): Observable<ClientActivitySummary> {
    return this.http
      .get<ApiSuccessResponse<ClientActivitySummary>>(`${environment.apiUrl}/dashboard/owner/clients`, {
        params: { days },
      })
      .pipe(map((response) => response.data));
  }

  getAnalystActivity(days: number): Observable<AnalystActivitySummary> {
    return this.http
      .get<ApiSuccessResponse<AnalystActivitySummary>>(`${environment.apiUrl}/dashboard/owner/analysts`, {
        params: { days },
      })
      .pipe(map((response) => response.data));
  }
}
