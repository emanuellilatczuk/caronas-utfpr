import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../../core/services/auth.service';
import { RideService, SessionExpiredError } from '../../../../core/services/ride.service';
import { VehicleService } from '../../../../core/services/vehicle.service';
import {
  futureDateTime,
  seatsRange,
  seatsWithinVehicle,
  trimmedLength,
} from '../../../../core/validators/ride.validators';
import { BottomNavbarComponent } from '../../../../shared/components/bottom-navbar/bottom-navbar.component';

@Component({
  selector: 'app-ride-form',
  imports: [ReactiveFormsModule, RouterLink, BottomNavbarComponent],
  templateUrl: './ride-form.component.html',
})
export class RideFormComponent implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly authService = inject(AuthService);
  private readonly rideService = inject(RideService);
  private readonly vehicleService = inject(VehicleService);
  private readonly router = inject(Router);

  readonly currentUser = this.authService.currentUser;
  readonly vehicles = this.vehicleService.vehicles;
  readonly canUseWomenOnly = computed(() => this.authService.currentUser()?.gender === 'female');
  readonly loadingVehicles = signal(true);
  readonly submitting = signal(false);
  readonly submitError = signal<string | null>(null);

  readonly form = this.fb.group(
    {
      origin: ['', [Validators.required, trimmedLength(3, 120)]],
      destination: ['', [Validators.required, trimmedLength(3, 120)]],
      meeting_point: [''],
      departure_time: ['', [Validators.required, futureDateTime()]],
      total_seats: this.fb.control<number | null>(null, [Validators.required, seatsRange(1, 6)]),
      vehicle_id: ['', [Validators.required]],
      women_only: [false],
    },
    { validators: seatsWithinVehicle(() => this.vehicles()) },
  );

  async ngOnInit(): Promise<void> {
    try {
      await this.vehicleService.getVehicles();
    } finally {
      this.loadingVehicles.set(false);
    }
  }

  async logout(): Promise<void> {
    await this.authService.logout();
    await this.router.navigateByUrl('/login');
  }

  async onSubmit(): Promise<void> {
    this.form.updateValueAndValidity();
    if (this.form.invalid || this.submitting()) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitError.set(null);
    this.submitting.set(true);
    const raw = this.form.getRawValue();

    try {
      await this.rideService.createRide({
        origin: raw.origin,
        destination: raw.destination,
        meeting_point: raw.meeting_point,
        departure_time: raw.departure_time,
        total_seats: Number(raw.total_seats),
        vehicle_id: raw.vehicle_id,
        women_only: this.canUseWomenOnly() && raw.women_only,
      });
      await this.router.navigateByUrl('/rides');
    } catch (error: unknown) {
      if (error instanceof SessionExpiredError) {
        return;
      }

      if (error instanceof Error && error.message) {
        this.submitError.set(error.message);
      } else {
        this.submitError.set('Não foi possível publicar a carona. Tente novamente.');
      }
    } finally {
      this.submitting.set(false);
    }
  }
}
