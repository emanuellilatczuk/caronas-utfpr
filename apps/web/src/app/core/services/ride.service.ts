import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { firstValueFrom, forkJoin, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { User } from '../models/user.model';
import { RideRequest } from '../models/ride-request.model';
import {
  Ride,
  RideDriver,
  RideReview,
  RideSearchCriteria,
  RideVehicle,
} from '../models/ride.model';
import { AuthService } from './auth.service';
import { NetworkStatusService } from './network-status.service';
import { NotificationService } from './notification.service';
import { OfflineCacheService } from './offline-cache.service';
import { VehicleService } from './vehicle.service';

export interface CreateRideInput {
  origin: string;
  destination: string;
  meeting_point: string;
  departure_time: string;
  total_seats: number;
  vehicle_id: string;
  women_only?: boolean;
}

export class SessionExpiredError extends Error {
  constructor(options?: ErrorOptions) {
    super('Sessão expirada', options);
    this.name = 'SessionExpiredError';
  }
}

const UNAUTHENTICATED_MESSAGE = 'Usuário não autenticado';
const PUBLISH_ERROR_MESSAGE = 'Não foi possível publicar a carona. Tente novamente.';
const START_ERROR_MESSAGE = 'Não foi possível iniciar a carona. Tente novamente.';
const COMPLETE_ERROR_MESSAGE = 'Não foi possível finalizar a carona. Tente novamente.';
const CANCEL_ERROR_MESSAGE = 'Não foi possível cancelar a carona. Tente novamente.';
const COUNT_AFFECTED_PASSENGERS_ERROR_MESSAGE =
  'Não foi possível verificar os passageiros afetados. Tente novamente.';
const FUTURE_DEPARTURE_MESSAGE = 'A data e o horário da carona devem ser futuros';
const SEATS_RANGE_MESSAGE = 'O número de vagas deve ser de no mínimo 1 e no máximo 6';
const SEATS_EXCEED_VEHICLE_MESSAGE =
  'O número de vagas não pode exceder os assentos do veículo selecionado';
const VEHICLE_REQUIRED_MESSAGE = 'Selecione um veículo cadastrado';
const WOMEN_ONLY_RESTRICTED_MESSAGE =
  'O Modo Elas por Elas é exclusivo para motoristas do gênero feminino';

@Injectable({
  providedIn: 'root',
})
export class RideService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly networkStatus = inject(NetworkStatusService);
  private readonly notificationService = inject(NotificationService);
  private readonly offlineCache = inject(OfflineCacheService);
  private readonly vehicleService = inject(VehicleService);
  private readonly restUrl = `${environment.supabaseUrl}/rest/v1`;

  private readonly myRidesSignal = signal<Ride[]>([]);
  readonly myRides = this.myRidesSignal.asReadonly();
  readonly openRides = computed(() => this.myRides().filter((ride) => ride.status === 'open'));
  readonly inProgressRides = computed(() =>
    this.myRides().filter((ride) => ride.status === 'in_progress'),
  );
  readonly completedRides = computed(() =>
    this.myRides().filter((ride) => ride.status === 'completed'),
  );
  readonly cancelledRides = computed(() =>
    this.myRides().filter((ride) => ride.status === 'cancelled'),
  );
  readonly history = computed(() =>
    this.myRides()
      .filter((ride) => ride.status === 'completed' || ride.status === 'cancelled')
      .sort(
        (a, b) => new Date(b.departure_time).getTime() - new Date(a.departure_time).getTime(),
      ),
  );

  async loadMyRides(): Promise<Ride[]> {
    const user = this.authService.currentUser();
    if (!user) {
      this.myRidesSignal.set([]);
      return [];
    }

    if (this.networkStatus.isOffline()) {
      const cached = this.offlineCache.getMyRides(user.id);
      if (cached !== null) {
        this.myRidesSignal.set(cached);
        return cached;
      }
      return this.myRidesSignal();
    }

    try {
      const rides = await this.getRides();
      const driverRides = rides.filter((ride) => ride.driver_id === user.id);
      this.myRidesSignal.set(driverRides);
      this.offlineCache.saveMyRides(user.id, driverRides);
      return driverRides;
    } catch (error: unknown) {
      if (isNetworkError(error)) {
        const cached = this.offlineCache.getMyRides(user.id);
        if (cached !== null) {
          this.myRidesSignal.set(cached);
          return cached;
        }
      }
      throw error;
    }
  }

  async createRide(input: CreateRideInput): Promise<Ride> {
    const user = this.authService.currentUser();
    if (!user) {
      throw new Error(UNAUTHENTICATED_MESSAGE);
    }

    if (input.women_only && user.gender !== 'female') {
      throw new Error(WOMEN_ONLY_RESTRICTED_MESSAGE);
    }

    if (!input.vehicle_id || !input.vehicle_id.trim()) {
      throw new Error(VEHICLE_REQUIRED_MESSAGE);
    }

    const departureTime = new Date(input.departure_time).getTime();
    if (Number.isNaN(departureTime) || departureTime <= Date.now()) {
      throw new Error(FUTURE_DEPARTURE_MESSAGE);
    }

    const totalSeats = Number(input.total_seats);
    if (!Number.isInteger(totalSeats) || totalSeats < 1 || totalSeats > 6) {
      throw new Error(SEATS_RANGE_MESSAGE);
    }

    if (this.vehicleService.vehicles().length === 0) {
      await this.vehicleService.getVehicles();
    }
    const vehicle = this.vehicleService.vehicles().find((v) => v.id === input.vehicle_id);
    if (!vehicle) {
      throw new Error(VEHICLE_REQUIRED_MESSAGE);
    }
    if (totalSeats > vehicle.seats) {
      throw new Error(SEATS_EXCEED_VEHICLE_MESSAGE);
    }

    const payload: Omit<Ride, 'id'> = {
      driver_id: user.id,
      vehicle_id: input.vehicle_id,
      origin: input.origin.trim(),
      destination: input.destination.trim(),
      meeting_point: input.meeting_point.trim(),
      departure_time: new Date(input.departure_time).toISOString(),
      total_seats: totalSeats,
      available_seats: totalSeats,
      women_only: Boolean(input.women_only),
      status: 'open',
      created_at: new Date().toISOString(),
    };

    try {
      return await firstValueFrom(
        this.http
          .post<Ride[]>(`${this.restUrl}/rides`, payload, {
            headers: { Prefer: 'return=representation' },
          })
          .pipe(map((rows) => rows[0])),
      );
    } catch (error: unknown) {
      throw mapRideHttpError(error, PUBLISH_ERROR_MESSAGE);
    }
  }

  async countAffectedPassengers(rideId: string): Promise<number> {
    try {
      const passengerIds = await this.getAcceptedPassengerIds(rideId);
      return passengerIds.length;
    } catch (error: unknown) {
      throw mapRideHttpError(error, COUNT_AFFECTED_PASSENGERS_ERROR_MESSAGE);
    }
  }

  async startRide(rideId: string): Promise<Ride> {
    return this.updateRideStatus(rideId, 'in_progress', START_ERROR_MESSAGE);
  }

  async completeRide(rideId: string): Promise<Ride> {
    return this.updateRideStatus(rideId, 'completed', COMPLETE_ERROR_MESSAGE);
  }

  async cancelRide(rideId: string): Promise<Ride> {
    try {
      const passengerIds = await this.getAcceptedPassengerIds(rideId);
      const updated = await this.patchRideStatus(rideId, 'cancelled');
      if (passengerIds.length > 0) {
        await this.notificationService.notifyRideCancelled(updated, passengerIds);
      }
      this.syncRideStatusInSignal(rideId, updated, 'cancelled');
      return updated;
    } catch (error: unknown) {
      throw mapRideHttpError(error, CANCEL_ERROR_MESSAGE);
    }
  }

  private async updateRideStatus(
    rideId: string,
    status: 'in_progress' | 'completed' | 'cancelled',
    errorMessage: string,
  ): Promise<Ride> {
    try {
      const updated = await this.patchRideStatus(rideId, status);
      this.syncRideStatusInSignal(rideId, updated, status);
      return updated;
    } catch (error: unknown) {
      throw mapRideHttpError(error, errorMessage);
    }
  }

  private async patchRideStatus(
    rideId: string,
    status: 'in_progress' | 'completed' | 'cancelled',
  ): Promise<Ride> {
    return firstValueFrom(
      this.http
        .patch<Ride[]>(
          `${this.restUrl}/rides`,
          { status },
          {
            params: { id: `eq.${rideId}` },
            headers: { Prefer: 'return=representation' },
          },
        )
        .pipe(map((rows) => rows[0])),
    );
  }

  private syncRideStatusInSignal(
    rideId: string,
    updated: Ride,
    status: 'in_progress' | 'completed' | 'cancelled',
  ): void {
    this.myRidesSignal.update((rides) =>
      rides.map((ride) => (ride.id === rideId ? { ...ride, ...updated, status } : ride)),
    );
    const user = this.authService.currentUser();
    if (user) {
      this.offlineCache.saveMyRides(user.id, this.myRidesSignal());
    }
  }

  private async getAcceptedPassengerIds(rideId: string): Promise<string[]> {
    // TODO #4: ride_requests accepted existem apenas como seed/teste até a US05 (#4).
    const requests = await firstValueFrom(
      this.http.get<RideRequest[]>(`${this.restUrl}/ride_requests`, {
        params: { ride_id: `eq.${rideId}`, status: 'eq.accepted', select: '*' },
      }),
    );
    return Array.from(
      new Set(
        requests
          .filter((request) => request.ride_id === rideId && request.status === 'accepted')
          .map((request) => request.passenger_id),
      ),
    );
  }

  async getRideById(id: string): Promise<Ride | null> {
    const user = this.authService.currentUser();

    if (this.networkStatus.isOffline()) {
      return user ? this.getCachedRideById(user.id, id) : null;
    }

    try {
      const rows = await firstValueFrom(
        this.http.get<Ride[]>(`${this.restUrl}/rides`, {
          params: { id: `eq.${id}`, select: '*' },
        }),
      );
      const ride = rows[0];
      if (!ride) {
        return null;
      }

      const { users, vehicles, reviews } = await firstValueFrom(
        forkJoin({
          users: this.http.get<User[]>(`${this.restUrl}/users`, {
            params: { id: `eq.${ride.driver_id}`, select: '*' },
          }),
          vehicles: this.http.get<RideVehicle[]>(`${this.restUrl}/vehicles`, {
            params: { id: `eq.${ride.vehicle_id}`, select: 'id,brand_model,color' },
          }),
          reviews: this.http.get<RideReview[]>(`${this.restUrl}/reviews`, {
            params: { reviewed_id: `eq.${ride.driver_id}`, select: '*' },
          }),
        }),
      );

      const hydrated = hydrateRides([ride], users, vehicles, reviews)[0];
      if (hydrated && user) {
        this.offlineCache.saveRideDetail(user.id, hydrated);
      }
      return hydrated;
    } catch (error: unknown) {
      if (error instanceof HttpErrorResponse) {
        if (error.status === 404) {
          return null;
        }
        if (error.status === 401) {
          throw new SessionExpiredError({ cause: error });
        }
        if (error.status === 0 && user) {
          const cached = this.getCachedRideById(user.id, id);
          if (cached) {
            return cached;
          }
        }
      }
      throw error;
    }
  }

  private getCachedRideById(userId: string, rideId: string): Ride | null {
    return (
      this.offlineCache.getRideDetail(userId, rideId) ??
      this.offlineCache.getMyRides(userId)?.find((ride) => ride.id === rideId) ??
      null
    );
  }

  async getRides(): Promise<Ride[]> {
    const { rides, users, vehicles, reviews } = await firstValueFrom(
      forkJoin({
        rides: this.http.get<Ride[]>(`${this.restUrl}/rides`, { params: { select: '*' } }),
        users: this.http.get<User[]>(`${this.restUrl}/users`, { params: { select: '*' } }),
        vehicles: this.http.get<RideVehicle[]>(`${this.restUrl}/vehicles`, {
          params: { select: '*' },
        }),
        reviews: this.http.get<RideReview[]>(`${this.restUrl}/reviews`, {
          params: { select: '*' },
        }),
      }),
    );

    return hydrateRides(rides, users, vehicles, reviews);
  }

  async searchRides(criteria: RideSearchCriteria): Promise<Ride[]> {
    const rides = await this.getRides();
    const origin = normalizeText(criteria.origin);
    const destination = normalizeText(criteria.destination);

    return rides.filter((ride) => {
      const departure = new Date(ride.departure_time);
      const driver = ride.driver;

      if (
        !origin ||
        !destination ||
        !Number.isFinite(departure.getTime()) ||
        departure.getTime() <= Date.now() ||
        getLocalDate(departure) !== criteria.date ||
        getLocalTime(departure) < criteria.time ||
        ride.status !== 'open' ||
        ride.available_seats <= 0 ||
        !normalizeText(ride.origin).includes(origin) ||
        !normalizeText(ride.destination).includes(destination)
      ) {
        return false;
      }

      if (criteria.womenOnly) {
        return (
          criteria.passengerGender === 'female' && ride.women_only && driver?.gender === 'female'
        );
      }

      return criteria.passengerGender === 'female' || !ride.women_only;
    });
  }
}

function normalizeText(value: string): string {
  return value
    .trim()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

function getLocalDate(value: Date): string {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, '0');
  const day = String(value.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getLocalTime(value: Date): string {
  const hours = String(value.getHours()).padStart(2, '0');
  const minutes = String(value.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

function isNetworkError(error: unknown): boolean {
  return error instanceof HttpErrorResponse && error.status === 0;
}

function mapRideHttpError(error: unknown, fallbackMessage: string): Error {
  if (error instanceof HttpErrorResponse && error.status === 401) {
    return new SessionExpiredError({ cause: error });
  }

  return new Error(fallbackMessage, { cause: error });
}

function hydrateRides(
  rides: Ride[],
  users: User[],
  vehicles: RideVehicle[],
  reviews: RideReview[],
): Ride[] {
  const ratingsByDriver = new Map<string, number[]>();
  reviews.forEach(({ reviewed_id, rating }) => {
    const ratings = ratingsByDriver.get(reviewed_id) ?? [];
    ratings.push(rating);
    ratingsByDriver.set(reviewed_id, ratings);
  });

  const drivers = new Map<string, RideDriver>(
    users.map((user) => {
      const ratings = ratingsByDriver.get(user.id) ?? [];
      return [
        user.id,
        {
          id: user.id,
          name: user.name,
          gender: user.gender,
          avatar_url: user.avatar_url,
          ...(ratings.length > 0
            ? {
                average_rating: ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length,
              }
            : {}),
        },
      ];
    }),
  );

  const vehicleById = new Map<string, RideVehicle>(
    vehicles.map((vehicle) => [
      vehicle.id,
      {
        id: vehicle.id,
        brand_model: vehicle.brand_model,
        color: vehicle.color,
      },
    ]),
  );

  return rides.map((ride) => ({
    ...ride,
    driver: drivers.get(ride.driver_id),
    vehicle: vehicleById.get(ride.vehicle_id),
  }));
}
