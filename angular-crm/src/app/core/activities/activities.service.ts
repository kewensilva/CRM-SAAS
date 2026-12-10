import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';

import { environment } from '../../../environments/environment';
import { Activity, CreateLeadActivityPayload } from '../../models/activity.model';
import { ApiSuccessResponse } from '../../models/auth.model';

const BASE = `${environment.apiUrl}/activities`;

@Injectable({ providedIn: 'root' })
export class ActivitiesService {
  constructor(private readonly http: HttpClient) {}

  // Todas as atividades da empresa (calendário de Atividades).
  list(): Observable<Activity[]> {
    return this.http.get<ApiSuccessResponse<Activity[]>>(BASE).pipe(map((response) => response.data));
  }

  listByLead(leadId: string): Observable<Activity[]> {
    return this.http
      .get<ApiSuccessResponse<Activity[]>>(BASE, { params: { leadId } })
      .pipe(map((response) => response.data));
  }

  create(payload: CreateLeadActivityPayload): Observable<Activity> {
    return this.http.post<ApiSuccessResponse<Activity>>(BASE, payload).pipe(map((response) => response.data));
  }

  complete(id: string): Observable<Activity> {
    return this.http.put<ApiSuccessResponse<Activity>>(`${BASE}/${id}/complete`, {}).pipe(map((response) => response.data));
  }

  cancel(id: string): Observable<Activity> {
    return this.http.put<ApiSuccessResponse<Activity>>(`${BASE}/${id}/cancel`, {}).pipe(map((response) => response.data));
  }
}
