import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';

import { environment } from '../../../environments/environment';
import { ApiSuccessResponse } from '../../models/auth.model';
import { LostReasonsReport, ReportPeriod, ReportSummary } from '../../models/report.model';

const lostReasonsParams = (period: ReportPeriod, sellerId: string | null): HttpParams => {
  const params = new HttpParams().set('startDate', period.startDate).set('endDate', period.endDate);

  return sellerId ? params.set('sellerId', sellerId) : params;
};

@Injectable({ providedIn: 'root' })
export class ReportsService {
  constructor(private readonly http: HttpClient) {}

  getSummary(period: ReportPeriod): Observable<ReportSummary> {
    const params = new HttpParams().set('startDate', period.startDate).set('endDate', period.endDate);

    return this.http
      .get<ApiSuccessResponse<ReportSummary>>(`${environment.apiUrl}/reports/summary`, { params })
      .pipe(map((response) => response.data));
  }

  // Sem vendedor: todos.
  getLostReasons(period: ReportPeriod, sellerId: string | null): Observable<LostReasonsReport> {
    return this.http
      .get<ApiSuccessResponse<LostReasonsReport>>(`${environment.apiUrl}/reports/lost-reasons`, {
        params: lostReasonsParams(period, sellerId),
      })
      .pipe(map((response) => response.data));
  }

  exportLostReasons(period: ReportPeriod, sellerId: string | null): Observable<Blob> {
    return this.http.get(`${environment.apiUrl}/reports/lost-reasons/export`, {
      params: lostReasonsParams(period, sellerId),
      responseType: 'blob',
    });
  }
}
