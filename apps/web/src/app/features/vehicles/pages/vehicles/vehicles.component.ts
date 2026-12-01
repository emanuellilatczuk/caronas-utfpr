import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CreateVehicleDto } from '../../../../core/models/vehicle.model';
import { DUPLICATE_PLATE_MESSAGE, VehicleService } from '../../../../core/services/vehicle.service';
import {
  normalizePlate,
  plateValidator,
  seatsValidator,
} from '../../../../core/validators/vehicle.validators';

@Component({
  selector: 'app-vehicles',
  imports: [RouterLink, ReactiveFormsModule],
  templateUrl: './vehicles.component.html',
})
export class VehiclesComponent implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly vehicleService = inject(VehicleService);

  readonly vehicles = this.vehicleService.vehicles;
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly submitting = signal(false);
  readonly formError = signal<string | null>(null);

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
    if (this.form.invalid || this.submitting()) {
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

    try {
      await this.vehicleService.createVehicle(dto);
      this.form.reset();
    } catch (error) {
      const message =
        error instanceof Error && error.message === DUPLICATE_PLATE_MESSAGE
          ? error.message
          : 'Não foi possível salvar o veículo. Tente novamente.';
      this.formError.set(message);
    } finally {
      this.submitting.set(false);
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
