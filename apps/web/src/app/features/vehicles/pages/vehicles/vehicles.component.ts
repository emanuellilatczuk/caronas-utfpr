import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CreateVehicleDto, VehicleWithLock } from '../../../../core/models/vehicle.model';
import {
  NetworkStatusService,
  OFFLINE_ACTION_ERROR_MESSAGE,
} from '../../../../core/services/network-status.service';
import {
  ACTIVE_RIDES_LOCK_MESSAGE,
  DUPLICATE_PLATE_MESSAGE,
  VehicleService,
} from '../../../../core/services/vehicle.service';
import {
  normalizePlate,
  plateValidator,
  seatsValidator,
} from '../../../../core/validators/vehicle.validators';
import { OfflineNoticeComponent } from '../../../../shared/components/offline-notice/offline-notice.component';

@Component({
  selector: 'app-vehicles',
  imports: [RouterLink, ReactiveFormsModule, OfflineNoticeComponent],
  templateUrl: './vehicles.component.html',
})
export class VehiclesComponent implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly networkStatus = inject(NetworkStatusService);
  private readonly vehicleService = inject(VehicleService);

  readonly isOffline = this.networkStatus.isOffline;

  readonly vehicles = this.vehicleService.vehicles;
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly submitting = signal(false);
  readonly formError = signal<string | null>(null);
  readonly editingVehicleId = signal<string | null>(null);
  readonly isEditing = computed(() => this.editingVehicleId() !== null);
  readonly vehiclePendingDeletion = signal<VehicleWithLock | null>(null);
  readonly deleting = signal(false);
  readonly deleteError = signal<string | null>(null);

  readonly form = this.fb.group({
    brand_model: ['', [Validators.required, Validators.pattern(/\S/)]],
    color: ['', [Validators.required, Validators.pattern(/\S/)]],
    plate: ['', [Validators.required, plateValidator()]],
    seats: this.fb.control<number | null>(null, [Validators.required, seatsValidator()]),
  });

  readonly vehiclesState = computed(() => {
    if (this.loading()) {
      return 'loading';
    }
    if (this.error()) {
      return 'error';
    }
    return this.vehicles().length ? 'loaded' : 'empty';
  });

  async ngOnInit(): Promise<void> {
    await this.loadVehicles();
  }

  async onSubmit(): Promise<void> {
    if (this.isOffline() || this.submitting()) {
      return;
    }

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.formError.set(null);

    const raw = this.form.getRawValue();
    const dto: CreateVehicleDto = {
      brand_model: raw.brand_model.trim(),
      color: raw.color.trim(),
      plate: normalizePlate(raw.plate),
      seats: Number(raw.seats),
    };

    const editingId = this.editingVehicleId();

    try {
      if (editingId) {
        await this.vehicleService.updateVehicle(editingId, dto);
        this.editingVehicleId.set(null);
      } else {
        await this.vehicleService.createVehicle(dto);
      }
      this.form.reset();
    } catch (error) {
      if (this.networkStatus.isNetworkFailure(error)) {
        this.formError.set(OFFLINE_ACTION_ERROR_MESSAGE);
        return;
      }

      const message =
        error instanceof Error &&
        (error.message === DUPLICATE_PLATE_MESSAGE || error.message === ACTIVE_RIDES_LOCK_MESSAGE)
          ? error.message
          : 'Não foi possível salvar o veículo. Tente novamente.';
      this.formError.set(message);
    } finally {
      this.submitting.set(false);
    }
  }

  startEdit(vehicle: VehicleWithLock): void {
    if (vehicle.hasActiveRides || this.isOffline()) {
      return;
    }

    this.formError.set(null);
    this.editingVehicleId.set(vehicle.id);
    this.form.setValue({
      brand_model: vehicle.brand_model,
      color: vehicle.color,
      plate: vehicle.plate,
      seats: vehicle.seats,
    });
    this.form.markAsPristine();
    this.form.markAsUntouched();
  }

  cancelEdit(): void {
    this.editingVehicleId.set(null);
    this.formError.set(null);
    this.form.reset();
  }

  requestDelete(vehicle: VehicleWithLock): void {
    if (vehicle.hasActiveRides || this.isOffline()) {
      return;
    }

    this.deleteError.set(null);
    this.vehiclePendingDeletion.set(vehicle);
  }

  cancelDelete(): void {
    if (this.deleting()) {
      return;
    }

    this.deleteError.set(null);
    this.vehiclePendingDeletion.set(null);
  }

  async confirmDelete(): Promise<void> {
    const vehicle = this.vehiclePendingDeletion();
    if (!vehicle || this.deleting() || this.isOffline()) {
      return;
    }

    this.deleting.set(true);
    this.deleteError.set(null);

    try {
      await this.vehicleService.deleteVehicle(vehicle.id);
      if (this.editingVehicleId() === vehicle.id) {
        this.cancelEdit();
      }
      this.vehiclePendingDeletion.set(null);
    } catch (error) {
      if (this.networkStatus.isNetworkFailure(error)) {
        this.deleteError.set(OFFLINE_ACTION_ERROR_MESSAGE);
        return;
      }

      const message =
        error instanceof Error && error.message === ACTIVE_RIDES_LOCK_MESSAGE
          ? error.message
          : 'Não foi possível excluir o veículo. Tente novamente.';
      this.deleteError.set(message);
    } finally {
      this.deleting.set(false);
    }
  }

  private async loadVehicles(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);

    try {
      await this.vehicleService.getVehicles();
    } catch {
      this.error.set('Não foi possível carregar seus veículos. Tente novamente.');
    } finally {
      this.loading.set(false);
    }
  }
}
