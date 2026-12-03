import { DatePipe, Location } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { Router } from '@angular/router';
import { RideStatus } from '../../../../core/models/ride.model';
import { AuthService } from '../../../../core/services/auth.service';
import { RideService } from '../../../../core/services/ride.service';
import { resolveRideDetail, RideDetailResolution } from '../../resolvers/ride-detail.resolver';

const RIDE_STATUS_LABELS: Record<RideStatus, string> = {
  open: 'Aberta',
  in_progress: 'Em andamento',
  completed: 'Concluída',
  cancelled: 'Cancelada',
};

@Component({
  selector: 'app-ride-detail',
  imports: [DatePipe],
  templateUrl: './ride-detail.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RideDetailComponent {
  private readonly location = inject(Location);
  private readonly router = inject(Router);
  private readonly rideService = inject(RideService);
  private readonly authService = inject(AuthService);

  readonly resolution = input<RideDetailResolution | null>(null);

  readonly retrying = signal(false);
  readonly currentResolution = linkedSignal(() => this.resolution());

  readonly ride = computed(() => {
    const res = this.currentResolution();
    return res?.status === 'loaded' ? res.ride : null;
  });

  readonly errorRideId = computed(() => {
    const res = this.currentResolution();
    return res?.status === 'error' ? res.rideId : null;
  });

  statusLabel(status: RideStatus): string {
    return RIDE_STATUS_LABELS[status];
  }

  goBack(): void {
    this.location.back();
  }

  async retry(): Promise<void> {
    const rideId = this.errorRideId();
    if (!rideId || this.retrying()) {
      return;
    }

    this.retrying.set(true);

    try {
      const result = await resolveRideDetail(
        rideId,
        this.rideService,
        this.authService.currentUser()?.gender,
      );

      if (result.status === 'redirect') {
        await this.router.navigateByUrl(result.redirectTo);
        return;
      }

      this.currentResolution.set(result);
    } finally {
      this.retrying.set(false);
    }
  }
}
