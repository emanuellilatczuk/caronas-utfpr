import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { firstValueFrom, forkJoin, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Ride } from '../models/ride.model';
import { User } from '../models/user.model';
import {
  CreateVehicleDto,
  UpdateVehicleDto,
  Vehicle,
  VehicleWithLock,
} from '../models/vehicle.model';
import { normalizePlate } from '../validators/vehicle.validators';
import { AuthService } from './auth.service';

export const DUPLICATE_PLATE_MESSAGE = 'Esta placa já está cadastrada';
export const ACTIVE_RIDES_LOCK_MESSAGE =
  'Não é possível alterar ou remover este veículo pois ele possui caronas agendadas. Cancele as caronas vinculadas antes de prosseguir';
const UNAUTHENTICATED_MESSAGE = 'Usuário não autenticado';

function isActiveRideStatus(status: Ride['status']): boolean {
  return status === 'open' || status === 'in_progress';
}

@Injectable({
  providedIn: 'root',
})
export class VehicleService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly restUrl = `${environment.supabaseUrl}/rest/v1`;

  private readonly _vehicles = signal<VehicleWithLock[]>([]);
  readonly vehicles = this._vehicles.asReadonly();
  readonly hasVehicles = computed(() => this.vehicles().length > 0);
  readonly activeRideVehicleIds = computed(
    () =>
      new Set(
        this.vehicles()
          .filter((vehicle) => vehicle.hasActiveRides)
          .map((vehicle) => vehicle.id),
      ),
  );

  /**
   * Lista os veículos do usuário autenticado marcando os que possuem caronas ativas.
   */
  async getVehicles(): Promise<VehicleWithLock[]> {
    const user = this.requireCurrentUser();

    const { vehicles, rides } = await firstValueFrom(
      forkJoin({
        vehicles: this.http.get<Vehicle[]>(`${this.restUrl}/vehicles`, {
          params: { user_id: `eq.${user.id}`, select: '*' },
        }),
        rides: this.http.get<Ride[]>(`${this.restUrl}/rides`, {
          params: { driver_id: `eq.${user.id}`, select: '*' },
        }),
      }),
    );

    const activeVehicleIds = new Set(
      rides.filter((ride) => isActiveRideStatus(ride.status)).map((ride) => ride.vehicle_id),
    );

    const result: VehicleWithLock[] = vehicles.map((vehicle) => ({
      ...vehicle,
      hasActiveRides: activeVehicleIds.has(vehicle.id),
    }));

    this._vehicles.set(result);
    return result;
  }

  /**
   * Cadastra um novo veículo para o usuário autenticado com placa normalizada e única.
   */
  async createVehicle(data: CreateVehicleDto): Promise<VehicleWithLock> {
    const user = this.requireCurrentUser();
    const normalizedPlate = normalizePlate(data.plate);

    await this.ensurePlateAvailable(normalizedPlate);

    const payload: Omit<Vehicle, 'id'> = {
      ...data,
      user_id: user.id,
      plate: normalizedPlate,
      created_at: new Date().toISOString(),
    };

    const created = await firstValueFrom(
      this.http
        .post<Vehicle[]>(`${this.restUrl}/vehicles`, payload, {
          headers: { Prefer: 'return=representation' },
        })
        .pipe(map((rows) => rows[0])),
    );

    const createdWithLock: VehicleWithLock = { ...created, hasActiveRides: false };
    this._vehicles.update((list) => [...list, createdWithLock]);
    return createdWithLock;
  }

  /**
   * Atualiza um veículo sem caronas ativas, normalizando a placa e validando unicidade.
   */
  async updateVehicle(id: string, changes: UpdateVehicleDto): Promise<VehicleWithLock> {
    this.requireCurrentUser();
    await this.ensureNoActiveRides(id);

    const payload: UpdateVehicleDto = { ...changes };
    if (payload.plate !== undefined) {
      const normalizedPlate = normalizePlate(payload.plate);
      await this.ensurePlateAvailable(normalizedPlate, id);
      payload.plate = normalizedPlate;
    }

    const updated = await firstValueFrom(
      this.http
        .patch<Vehicle[]>(`${this.restUrl}/vehicles`, payload, {
          params: { id: `eq.${id}` },
          headers: { Prefer: 'return=representation' },
        })
        .pipe(map((rows) => rows[0])),
    );

    const updatedWithLock: VehicleWithLock = { ...updated, hasActiveRides: false };
    this._vehicles.update((list) =>
      list.map((vehicle) => (vehicle.id === id ? updatedWithLock : vehicle)),
    );
    return updatedWithLock;
  }

  /**
   * Remove permanentemente um veículo que não possui caronas ativas vinculadas.
   */
  async deleteVehicle(id: string): Promise<void> {
    this.requireCurrentUser();
    await this.ensureNoActiveRides(id);

    await firstValueFrom(
      this.http.delete<void>(`${this.restUrl}/vehicles`, {
        params: { id: `eq.${id}` },
      }),
    );
    this._vehicles.update((list) => list.filter((vehicle) => vehicle.id !== id));
  }

  private requireCurrentUser(): User {
    const user = this.authService.currentUser();
    if (!user) {
      throw new Error(UNAUTHENTICATED_MESSAGE);
    }
    return user;
  }

  private async ensurePlateAvailable(
    normalizedPlate: string,
    excludeVehicleId?: string,
  ): Promise<void> {
    const existing = await firstValueFrom(
      this.http.get<Vehicle[]>(`${this.restUrl}/vehicles`, {
        params: { plate: `eq.${normalizedPlate}`, select: '*' },
      }),
    );

    const hasConflict = existing.some((vehicle) => vehicle.id !== excludeVehicleId);
    if (hasConflict) {
      throw new Error(DUPLICATE_PLATE_MESSAGE);
    }
  }

  private async ensureNoActiveRides(vehicleId: string): Promise<void> {
    const rides = await firstValueFrom(
      this.http.get<Ride[]>(`${this.restUrl}/rides`, {
        params: { vehicle_id: `eq.${vehicleId}`, select: '*' },
      }),
    );

    if (rides.some((ride) => isActiveRideStatus(ride.status))) {
      throw new Error(ACTIVE_RIDES_LOCK_MESSAGE);
    }
  }
}
