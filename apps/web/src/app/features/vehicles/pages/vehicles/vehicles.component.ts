import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { VehicleService } from '../../../../core/services/vehicle.service';

@Component({
  selector: 'app-vehicles',
  imports: [RouterLink],
  templateUrl: './vehicles.component.html',
})
export class VehiclesComponent implements OnInit {
  private readonly vehicleService = inject(VehicleService);

  readonly vehicles = this.vehicleService.vehicles;
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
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
