import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom, forkJoin, map, Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Notification, NotificationType } from '../models/notification.model';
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

    const requests = passengerIds.map((passengerId) =>
      this.createNotification(passengerId, ride.id, 'ride_cancelled', message, createdAt),
    );

    return firstValueFrom(forkJoin(requests));
  }

  async notifyRequestReceived(ride: Ride, passengerName?: string): Promise<Notification> {
    const actor = passengerName?.trim() || 'Um passageiro';
    const message = `${actor} solicitou vaga na carona ${ride.origin} → ${ride.destination}.`;
    return firstValueFrom(
      this.createNotification(ride.driver_id, ride.id, 'request_received', message),
    );
  }

  async notifyRequestRejected(ride: Ride, passengerId: string): Promise<Notification> {
    const message = `Sua solicitação para a carona ${ride.origin} → ${ride.destination} foi recusada.`;
    return firstValueFrom(
      this.createNotification(passengerId, ride.id, 'request_rejected', message),
    );
  }

  async notifyRequestExpired(ride: Ride, passengerId: string): Promise<Notification> {
    const message = `Sua solicitação para a carona ${ride.origin} → ${ride.destination} expirou sem resposta.`;
    return firstValueFrom(
      this.createNotification(passengerId, ride.id, 'request_expired', message),
    );
  }

  async notifyBookingCancelled(ride: Ride, passengerName?: string): Promise<Notification> {
    const actor = passengerName?.trim() || 'Um passageiro';
    const message = `${actor} cancelou a reserva na carona ${ride.origin} → ${ride.destination}.`;
    return firstValueFrom(
      this.createNotification(ride.driver_id, ride.id, 'booking_cancelled', message),
    );
  }

  private createNotification(
    userId: string,
    rideId: string,
    type: NotificationType,
    message: string,
    createdAt = new Date().toISOString(),
  ): Observable<Notification> {
    const payload: Omit<Notification, 'id'> = {
      user_id: userId,
      ride_id: rideId,
      type,
      message,
      read_at: null,
      created_at: createdAt,
    };

    return this.http
      .post<Notification[] | null>(`${this.restUrl}/notifications`, payload, {
        headers: { Prefer: 'return=minimal' },
      })
      .pipe(map((rows) => rows?.[0] ?? { id: '', ...payload }));
  }
}
