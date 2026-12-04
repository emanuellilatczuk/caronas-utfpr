import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  DriverRideRequest,
  PassengerRideRequest,
  RideRequest,
} from '../models/ride-request.model';
import { Ride } from '../models/ride.model';
import { AuthService } from './auth.service';
import { NetworkStatusService } from './network-status.service';
import { NotificationService } from './notification.service';
import { OfflineCacheService } from './offline-cache.service';
import { SessionExpiredError } from './ride.service';

const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;

const UNAUTHENTICATED_MESSAGE = 'Usuário não autenticado';
const CREATE_REQUEST_ERROR_MESSAGE = 'Não foi possível solicitar a carona. Tente novamente.';
const LOAD_REQUESTS_ERROR_MESSAGE = 'Não foi possível carregar as solicitações. Tente novamente.';
const ACCEPT_REQUEST_ERROR_MESSAGE = 'Não foi possível aceitar a solicitação. Tente novamente.';
const REJECT_REQUEST_ERROR_MESSAGE = 'Não foi possível recusar a solicitação. Tente novamente.';
const CANCEL_REQUEST_ERROR_MESSAGE = 'Não foi possível cancelar a solicitação. Tente novamente.';
const VALIDATE_PIN_ERROR_MESSAGE = 'Não foi possível validar o PIN. Tente novamente.';
const NO_SEATS_AVAILABLE_MESSAGE = 'Esta carona não possui mais vagas disponíveis';

export function calculateRequestExpiresAt(departureTime: string, now = new Date()): string {
  const departureMs = new Date(departureTime).getTime();
  const nowMs = now.getTime();
  const diffHours = (departureMs - nowMs) / HOUR_MS;

  let ttlMs: number;
  if (diffHours > 48) {
    ttlMs = 24 * HOUR_MS;
  } else if (diffHours >= 12) {
    ttlMs = 6 * HOUR_MS;
  } else if (diffHours >= 2) {
    ttlMs = 1 * HOUR_MS;
  } else {
    ttlMs = 15 * MINUTE_MS;
  }

  return new Date(nowMs + ttlMs).toISOString();
}

@Injectable({
  providedIn: 'root',
})
export class RideRequestService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly networkStatus = inject(NetworkStatusService);
  private readonly notificationService = inject(NotificationService);
  private readonly offlineCache = inject(OfflineCacheService);
  private readonly restUrl = `${environment.supabaseUrl}/rest/v1`;

  private readonly passengerRequestsSignal = signal<PassengerRideRequest[]>([]);
  readonly passengerRequests = this.passengerRequestsSignal.asReadonly();

  private readonly driverRequestsByRideSignal = signal<Record<string, DriverRideRequest[]>>({});
  readonly driverRequestsByRide = this.driverRequestsByRideSignal.asReadonly();

  async createRequest(ride: Ride): Promise<RideRequest> {
    const user = this.authService.currentUser();
    if (!user) {
      throw new Error(UNAUTHENTICATED_MESSAGE);
    }

    const payload = {
      ride_id: ride.id,
      passenger_id: user.id,
      status: 'pending' as const,
      expires_at: calculateRequestExpiresAt(ride.departure_time),
    };

    try {
      const rows = await firstValueFrom(
        this.http.post<RideRequest[]>(`${this.restUrl}/ride_requests`, payload, {
          headers: { Prefer: 'return=representation' },
        }),
      );
      const created = rows[0];
      const enriched: PassengerRideRequest = { ...created, ride };
      this.passengerRequestsSignal.update((current) => [enriched, ...current]);
      await this.notifySafely(() =>
        this.notificationService.notifyRequestReceived(ride, user.name),
      );
      return created;
    } catch (error) {
      throw mapRequestHttpError(error, CREATE_REQUEST_ERROR_MESSAGE);
    }
  }

  async loadPassengerRequests(): Promise<PassengerRideRequest[]> {
    const user = this.authService.currentUser();
    if (!user) {
      this.passengerRequestsSignal.set([]);
      return [];
    }

    if (this.networkStatus.isOffline()) {
      const cached = this.offlineCache.getPassengerRequests(user.id);
      if (cached !== null) {
        this.passengerRequestsSignal.set(cached);
        return cached;
      }
      return this.passengerRequestsSignal();
    }

    try {
      const rows = await firstValueFrom(
        this.http.get<PassengerRideRequest[]>(`${this.restUrl}/ride_requests`, {
          params: {
            passenger_id: `eq.${user.id}`,
            select:
              '*,ride:rides(*,driver:users!rides_driver_id_fkey(id,name,gender,avatar_url),vehicle:vehicles(id,brand_model,color)),pin:ride_request_pins(request_id,passenger_id,pin_code,created_at)',
            order: 'created_at.desc',
          },
        }),
      );

      const normalized = rows.map(normalizePassengerRequest);
      const resolved = await this.expireOverdueRequests(normalized, (req) => req.ride);
      this.passengerRequestsSignal.set(resolved);
      this.offlineCache.savePassengerRequests(user.id, resolved);
      return resolved;
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.status === 0) {
        const cached = this.offlineCache.getPassengerRequests(user.id);
        if (cached !== null) {
          this.passengerRequestsSignal.set(cached);
          return cached;
        }
      }
      throw mapRequestHttpError(error, LOAD_REQUESTS_ERROR_MESSAGE);
    }
  }

  async loadDriverRequests(ride: Ride): Promise<DriverRideRequest[]> {
    const user = this.authService.currentUser();
    if (!user) {
      return [];
    }

    if (this.networkStatus.isOffline()) {
      const cached = this.offlineCache.getDriverRequests(user.id, ride.id);
      if (cached !== null) {
        this.driverRequestsByRideSignal.update((current) => ({
          ...current,
          [ride.id]: cached,
        }));
        return cached;
      }
      return this.driverRequestsByRideSignal()[ride.id] ?? [];
    }

    try {
      const rows = await firstValueFrom(
        this.http.get<DriverRideRequest[]>(`${this.restUrl}/ride_requests`, {
          params: {
            ride_id: `eq.${ride.id}`,
            select: '*,passenger:users!ride_requests_passenger_id_fkey(id,name,gender,avatar_url)',
            order: 'created_at.asc',
          },
        }),
      );

      const resolved = await this.expireOverdueRequests(rows, () => ride);
      this.driverRequestsByRideSignal.update((current) => ({
        ...current,
        [ride.id]: resolved,
      }));
      this.offlineCache.saveDriverRequests(user.id, ride.id, resolved);
      return resolved;
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.status === 0) {
        const cached = this.offlineCache.getDriverRequests(user.id, ride.id);
        if (cached !== null) {
          this.driverRequestsByRideSignal.update((current) => ({
            ...current,
            [ride.id]: cached,
          }));
          return cached;
        }
      }
      throw mapRequestHttpError(error, LOAD_REQUESTS_ERROR_MESSAGE);
    }
  }

  async acceptRequest(requestId: string, ride: Ride): Promise<RideRequest> {
    const user = this.authService.currentUser();
    if (!user) {
      throw new Error(UNAUTHENTICATED_MESSAGE);
    }

    try {
      const updated = await this.patchRequestStatus(requestId, 'accepted');
      this.updateDriverRequestInSignal(ride.id, requestId, { ...updated, status: 'accepted' });
      return updated;
    } catch (error) {
      throw mapRequestHttpError(error, ACCEPT_REQUEST_ERROR_MESSAGE);
    }
  }

  async rejectRequest(requestId: string, ride: Ride): Promise<RideRequest> {
    const user = this.authService.currentUser();
    if (!user) {
      throw new Error(UNAUTHENTICATED_MESSAGE);
    }

    try {
      const updated = await this.patchRequestStatus(requestId, 'rejected');
      await this.notifySafely(() =>
        this.notificationService.notifyRequestRejected(ride, updated.passenger_id),
      );
      this.updateDriverRequestInSignal(ride.id, requestId, { ...updated, status: 'rejected' });
      return updated;
    } catch (error) {
      throw mapRequestHttpError(error, REJECT_REQUEST_ERROR_MESSAGE);
    }
  }

  async cancelRequest(request: PassengerRideRequest): Promise<RideRequest> {
    const user = this.authService.currentUser();
    if (!user) {
      throw new Error(UNAUTHENTICATED_MESSAGE);
    }

    try {
      const updated = await this.patchRequestStatus(request.id, 'cancelled');
      if (request.status === 'accepted' && request.ride) {
        const ride = request.ride;
        await this.notifySafely(() =>
          this.notificationService.notifyBookingCancelled(ride, user.name),
        );
      }
      this.passengerRequestsSignal.update((current) =>
        current.map((item) =>
          item.id === request.id ? { ...item, ...updated, status: 'cancelled' } : item,
        ),
      );
      return updated;
    } catch (error) {
      throw mapRequestHttpError(error, CANCEL_REQUEST_ERROR_MESSAGE);
    }
  }

  async validateBoardingPin(requestId: string, rideId: string, pin: string): Promise<boolean> {
    const user = this.authService.currentUser();
    if (!user) {
      throw new Error(UNAUTHENTICATED_MESSAGE);
    }

    try {
      const isValid = await firstValueFrom(
        this.http.post<boolean>(`${this.restUrl}/rpc/validate_boarding_pin`, {
          p_request_id: requestId,
          p_pin: pin,
        }),
      );
      if (isValid) {
        this.updateDriverRequestInSignal(rideId, requestId, {
          validated_at: new Date().toISOString(),
        });
      }
      return isValid;
    } catch (error) {
      throw mapRequestHttpError(error, VALIDATE_PIN_ERROR_MESSAGE);
    }
  }

  private async notifySafely(operation: () => Promise<unknown>): Promise<void> {
    try {
      await operation();
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.status === 401) {
        throw error;
      }
    }
  }

  private async patchRequestStatus(
    requestId: string,
    status: RideRequest['status'],
  ): Promise<RideRequest> {
    const rows = await firstValueFrom(
      this.http.patch<RideRequest[]>(
        `${this.restUrl}/ride_requests`,
        { status },
        {
          params: { id: `eq.${requestId}` },
          headers: { Prefer: 'return=representation' },
        },
      ),
    );
    return rows[0];
  }

  private updateDriverRequestInSignal(
    rideId: string,
    requestId: string,
    patch: Partial<DriverRideRequest>,
  ): void {
    this.driverRequestsByRideSignal.update((current) => {
      const list = current[rideId];
      if (!list) {
        return current;
      }
      return {
        ...current,
        [rideId]: list.map((item) => (item.id === requestId ? { ...item, ...patch } : item)),
      };
    });
  }

  private async expireOverdueRequests<T extends RideRequest>(
    requests: T[],
    getRide: (request: T) => Ride | undefined,
  ): Promise<T[]> {
    const nowMs = Date.now();
    const updated = await Promise.all(
      requests.map(async (request) => {
        if (!isExpiredPendingRequest(request, nowMs)) {
          return request;
        }

        await this.patchRequestStatus(request.id, 'expired');

        const ride = getRide(request);
        if (ride) {
          await this.notificationService.notifyRequestExpired(ride, request.passenger_id);
        }

        return {
          ...request,
          status: 'expired' as const,
        };
      }),
    );

    return updated;
  }
}

function normalizePassengerRequest(request: PassengerRideRequest): PassengerRideRequest {
  const pinRecord = Array.isArray(request.pin) ? request.pin[0] : request.pin;
  return {
    ...request,
    pin_code: request.pin_code ?? pinRecord?.pin_code,
  };
}

function isExpiredPendingRequest(request: RideRequest, nowMs: number): boolean {
  if (request.status !== 'pending' || !request.expires_at) {
    return false;
  }
  const expiresAtMs = new Date(request.expires_at).getTime();
  return Number.isFinite(expiresAtMs) && expiresAtMs <= nowMs;
}

function mapRequestHttpError(error: unknown, fallbackMessage: string): Error {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 401) {
      return new SessionExpiredError({ cause: error });
    }
    const serverMessage = extractHttpErrorMessage(error);
    if (
      serverMessage.includes(NO_SEATS_AVAILABLE_MESSAGE) ||
      serverMessage.includes('available_seats')
    ) {
      return new Error(NO_SEATS_AVAILABLE_MESSAGE, { cause: error });
    }
  }
  return new Error(fallbackMessage, { cause: error });
}

function extractHttpErrorMessage(error: HttpErrorResponse): string {
  const payload = error.error;
  if (typeof payload === 'string') {
    return payload;
  }
  if (payload && typeof payload === 'object') {
    const record = payload as Record<string, unknown>;
    return [record['message'], record['details'], record['hint']]
      .filter((value): value is string => typeof value === 'string')
      .join(' ');
  }
  return error.message ?? '';
}
