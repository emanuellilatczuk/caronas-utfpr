import { DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../../core/services/auth.service';
import { Ride } from '../../../../core/models/ride.model';
import { NetworkStatusService } from '../../../../core/services/network-status.service';
import { RideRequestService } from '../../../../core/services/ride-request.service';
import { RideService, SessionExpiredError } from '../../../../core/services/ride.service';
import { BottomNavbarComponent } from '../../../../shared/components/bottom-navbar/bottom-navbar.component';
import { OfflineNoticeComponent } from '../../../../shared/components/offline-notice/offline-notice.component';

const NO_SEATS_AVAILABLE_MESSAGE = 'Esta carona não possui mais vagas disponíveis';

const trimRequiredValidator: ValidatorFn = (
  control: AbstractControl<string>,
): ValidationErrors | null =>
  typeof control.value === 'string' && control.value.trim().length === 0
    ? { required: true }
    : null;

@Component({
  selector: 'app-home',
  imports: [DatePipe, ReactiveFormsModule, BottomNavbarComponent, OfflineNoticeComponent],
  templateUrl: './home.component.html',
})
export class HomeComponent implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly authService = inject(AuthService);
  private readonly networkStatus = inject(NetworkStatusService);
  private readonly rideService = inject(RideService);
  private readonly rideRequestService = inject(RideRequestService);
  private readonly router = inject(Router);

  readonly isOffline = this.networkStatus.isOffline;
  readonly currentUser = this.authService.currentUser;
  readonly canSeeWomenOnlyFilter = computed(() => this.currentUser()?.gender === 'female');
  readonly searchState = signal<'not-searched' | 'loading' | 'results' | 'empty' | 'error'>(
    'not-searched',
  );
  readonly searchResults = signal<Ride[]>([]);
  readonly searchError = signal<string | null>(null);
  readonly requestingRideId = signal<string | null>(null);
  readonly requestError = signal<{ rideId: string; message: string } | null>(null);

  readonly activeRequestStatusByRideId = computed(() => {
    const map = new Map<string, 'pending' | 'accepted'>();
    for (const request of this.rideRequestService.passengerRequests()) {
      if (request.status === 'pending' || request.status === 'accepted') {
        map.set(request.ride_id, request.status);
      }
    }
    return map;
  });

  readonly searchForm = this.fb.group({
    origin: ['', [Validators.required, trimRequiredValidator]],
    destination: ['', [Validators.required, trimRequiredValidator]],
    date: ['', [Validators.required]],
    time: ['', [Validators.required]],
    womenOnly: this.fb.control(false),
  });

  ngOnInit(): void {
    void this.loadPassengerRequestsSafely();
  }

  async onSearch(): Promise<void> {
    if (this.isOffline() || this.searchState() === 'loading') {
      return;
    }

    if (this.searchForm.invalid) {
      this.searchForm.markAllAsTouched();
      return;
    }

    const user = this.currentUser();
    if (!user) {
      this.searchError.set('Não foi possível identificar o usuário para realizar a busca.');
      this.searchState.set('error');
      return;
    }

    this.searchState.set('loading');
    this.searchError.set(null);
    this.requestError.set(null);

    try {
      const rides = await this.fetchSearchResults(user);
      this.searchResults.set(rides);
      this.searchState.set(rides.length > 0 ? 'results' : 'empty');
    } catch (error: unknown) {
      this.searchResults.set([]);
      this.searchError.set(
        this.isNetworkFailure(error)
          ? 'Não foi possível buscar caronas por falta de conexão com a internet.'
          : 'Não foi possível buscar caronas. Tente novamente.',
      );
      this.searchState.set('error');
    }
  }

  async logout(): Promise<void> {
    await this.authService.logout();
    await this.router.navigateByUrl('/login');
  }

  isDriverOf(ride: Ride): boolean {
    return this.currentUser()?.id === ride.driver_id;
  }

  getActiveRequestStatus(rideId: string): 'pending' | 'accepted' | undefined {
    return this.activeRequestStatusByRideId().get(rideId);
  }

  canRequestRide(ride: Ride): boolean {
    return (
      !this.isDriverOf(ride) &&
      !this.getActiveRequestStatus(ride.id) &&
      ride.status === 'open' &&
      ride.available_seats > 0
    );
  }

  requestStatusLabel(status: 'pending' | 'accepted'): string {
    return status === 'pending' ? 'Solicitação Pendente' : 'Reserva Confirmada';
  }

  async requestRide(ride: Ride): Promise<void> {
    if (this.isOffline() || this.requestingRideId()) {
      return;
    }

    this.requestingRideId.set(ride.id);
    this.requestError.set(null);

    try {
      await this.rideRequestService.createRequest(ride);
      await this.router.navigate(['/rides'], {
        queryParams: { tab: 'passenger' },
      });
    } catch (error: unknown) {
      if (error instanceof SessionExpiredError) {
        await this.router.navigateByUrl('/login');
        return;
      }

      const message = this.isNetworkFailure(error)
        ? 'Não foi possível concluir a operação por falta de conexão com a internet.'
        : error instanceof Error && error.message
          ? error.message
          : 'Não foi possível solicitar a carona. Tente novamente.';
      this.requestError.set({ rideId: ride.id, message });

      if (message === NO_SEATS_AVAILABLE_MESSAGE) {
        await this.reloadSearchResults();
      }
    } finally {
      this.requestingRideId.set(null);
    }
  }

  private isNetworkFailure(error: unknown): boolean {
    if (this.isOffline()) {
      return true;
    }
    if (error instanceof TypeError && /fetch|network/i.test(error.message)) {
      return true;
    }
    return (
      typeof error === 'object' &&
      error !== null &&
      'status' in error &&
      (error as { status: unknown }).status === 0
    );
  }

  private async loadPassengerRequestsSafely(): Promise<void> {
    if (!this.currentUser()) {
      return;
    }
    try {
      await this.rideRequestService.loadPassengerRequests();
    } catch {
      // Não bloqueia a busca inicial caso o carregamento de solicitações falhe.
    }
  }

  private async reloadSearchResults(): Promise<void> {
    const user = this.currentUser();
    if (!user || this.searchForm.invalid) {
      return;
    }

    try {
      const rides = await this.fetchSearchResults(user);
      this.searchResults.set(rides);
    } catch {
      // Mantém os resultados e a mensagem de erro já exibida.
    }
  }

  private fetchSearchResults(user: { gender: 'female' | 'male' | 'other' }): Promise<Ride[]> {
    const { origin, destination, date, time } = this.searchForm.getRawValue();
    return this.rideService.searchRides({
      origin,
      destination,
      date,
      time,
      passengerGender: user.gender,
      womenOnly: this.canSeeWomenOnlyFilter() && this.searchForm.controls.womenOnly.value,
    });
  }

  navigateToSavedRouteRegistration(): void {
    const { origin, destination, time } = this.searchForm.getRawValue();
    void this.router.navigate(['/profile/saved-routes'], {
      queryParams: { origin, destination, time },
    });
  }
}
