import { DatePipe, Location } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  OnInit,
  signal,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { RideStatus } from '../../../../core/models/ride.model';
import { AuthService } from '../../../../core/services/auth.service';
import {
  NetworkStatusService,
  OFFLINE_ACTION_ERROR_MESSAGE,
} from '../../../../core/services/network-status.service';
import { RideRequestService } from '../../../../core/services/ride-request.service';
import { RideService, SessionExpiredError } from '../../../../core/services/ride.service';
import { OfflineNoticeComponent } from '../../../../shared/components/offline-notice/offline-notice.component';
import { resolveRideDetail, RideDetailResolution } from '../../resolvers/ride-detail.resolver';

const NO_SEATS_AVAILABLE_MESSAGE = 'Esta carona não possui mais vagas disponíveis';

const RIDE_STATUS_LABELS: Record<RideStatus, string> = {
  open: 'Aberta',
  in_progress: 'Em andamento',
  completed: 'Concluída',
  cancelled: 'Cancelada',
};

@Component({
  selector: 'app-ride-detail',
  imports: [DatePipe, RouterLink, OfflineNoticeComponent],
  templateUrl: './ride-detail.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RideDetailComponent implements OnInit {
  private readonly location = inject(Location);
  private readonly router = inject(Router);
  private readonly rideService = inject(RideService);
  private readonly rideRequestService = inject(RideRequestService);
  private readonly authService = inject(AuthService);
  private readonly networkStatus = inject(NetworkStatusService);

  readonly resolution = input<RideDetailResolution | null>(null);

  readonly isOffline = this.networkStatus.isOffline;
  readonly retrying = signal(false);
  readonly requesting = signal(false);
  readonly requestError = signal<string | null>(null);
  readonly currentResolution = linkedSignal(() => this.resolution());

  readonly ride = computed(() => {
    const res = this.currentResolution();
    return res?.status === 'loaded' ? res.ride : null;
  });

  readonly errorRideId = computed(() => {
    const res = this.currentResolution();
    return res?.status === 'error' ? res.rideId : null;
  });

  readonly isDriver = computed(() => {
    const currentRide = this.ride();
    const currentUser = this.authService.currentUser();
    return Boolean(currentRide && currentUser && currentRide.driver_id === currentUser.id);
  });

  readonly activeRequestStatus = computed<'pending' | 'accepted' | null>(() => {
    const currentRide = this.ride();
    if (!currentRide) {
      return null;
    }
    const active = this.rideRequestService
      .passengerRequests()
      .find(
        (req) =>
          req.ride_id === currentRide.id &&
          (req.status === 'pending' || req.status === 'accepted'),
      );
    return active ? (active.status as 'pending' | 'accepted') : null;
  });

  readonly canRequestRide = computed(() => {
    const currentRide = this.ride();
    return Boolean(
      currentRide &&
        currentRide.status === 'open' &&
        currentRide.available_seats > 0 &&
        !this.isDriver() &&
        !this.activeRequestStatus(),
    );
  });

  ngOnInit(): void {
    void this.loadPassengerRequestsSafely();
  }

  statusLabel(status: RideStatus): string {
    return RIDE_STATUS_LABELS[status];
  }

  requestStatusLabel(status: 'pending' | 'accepted'): string {
    return status === 'pending' ? 'Solicitação Pendente' : 'Reserva Confirmada';
  }

  goBack(): void {
    this.location.back();
  }

  async requestRide(): Promise<void> {
    const currentRide = this.ride();
    if (this.isOffline() || !currentRide || this.requesting()) {
      return;
    }

    this.requesting.set(true);
    this.requestError.set(null);

    try {
      await this.rideRequestService.createRequest(currentRide);
      await this.router.navigate(['/rides'], {
        queryParams: { tab: 'passenger' },
      });
    } catch (error: unknown) {
      if (error instanceof SessionExpiredError) {
        await this.router.navigateByUrl('/login');
        return;
      }

      if (this.networkStatus.isNetworkFailure(error)) {
        this.requestError.set(OFFLINE_ACTION_ERROR_MESSAGE);
        return;
      }

      const message =
        error instanceof Error && error.message
          ? error.message
          : 'Não foi possível solicitar a carona. Tente novamente.';
      this.requestError.set(message);

      if (message === NO_SEATS_AVAILABLE_MESSAGE) {
        await this.reloadRide(currentRide.id);
      }
    } finally {
      this.requesting.set(false);
    }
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
        this.networkStatus.isOffline(),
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

  private async loadPassengerRequestsSafely(): Promise<void> {
    if (!this.authService.currentUser()) {
      return;
    }

    try {
      await this.rideRequestService.loadPassengerRequests();
    } catch {
      // Não bloqueia a visualização dos detalhes caso a consulta de solicitações falhe.
    }
  }

  private async reloadRide(rideId: string): Promise<void> {
    try {
      const updatedRide = await this.rideService.getRideById(rideId);
      if (updatedRide) {
        this.currentResolution.set({ status: 'loaded', ride: updatedRide });
      }
    } catch (error: unknown) {
      if (error instanceof SessionExpiredError) {
        await this.router.navigateByUrl('/login');
      }
    }
  }
}
