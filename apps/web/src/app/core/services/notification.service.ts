import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom, forkJoin, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Notification } from '../models/notification.model';
import { Ride } from '../models/ride.model';

@Injectable({
  providedIn: 'root',
})
export class NotificationService {
  private readonly http = inject(HttpClient);
  private readonly restUrl = `${environment.supabaseUrl}/rest/v1`;

  async notifyRideCancelled(ride: Ride, passengerIds: string[]): Promise<Notification[]> {
    if (passengerIds.length === 0) {
      return [];
    }

    const createdAt = new Date().toISOString();
    const message = `A carona ${ride.origin} → ${ride.destination} foi cancelada pelo motorista.`;

    const requests = passengerIds.map((passengerId) => {
      const payload: Omit<Notification, 'id'> = {
        user_id: passengerId,
        ride_id: ride.id,
        type: 'ride_cancelled',
        message,
        read_at: null,
        created_at: createdAt,
      };
      return this.http
        .post<Notification[]>(`${this.restUrl}/notifications`, payload, {
          headers: { Prefer: 'return=representation' },
        })
        .pipe(map((rows) => rows[0]));
    });

    return firstValueFrom(forkJoin(requests));
  }
}
