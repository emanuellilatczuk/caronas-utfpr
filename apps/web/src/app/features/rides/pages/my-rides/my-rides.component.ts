import { DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  DriverRideRequest,
  PassengerRideRequest,
} from '../../../../core/models/ride-request.model';
import { Ride } from '../../../../core/models/ride.model';
import { AuthService } from '../../../../core/services/auth.service';
import {
  NetworkStatusService,
  OFFLINE_ACTION_ERROR_MESSAGE,
} from '../../../../core/services/network-status.service';
import { RideRequestService } from '../../../../core/services/ride-request.service';
import { RideService, SessionExpiredError } from '../../../../core/services/ride.service';
import { BottomNavbarComponent } from '../../../../shared/components/bottom-navbar/bottom-navbar.component';
import { OfflineNoticeComponent } from '../../../../shared/components/offline-notice/offline-notice.component';

type RidesTab = 'driver' | 'passenger';

@Component({
  selector: 'app-my-rides',
  imports: [DatePipe, RouterLink, BottomNavbarComponent, OfflineNoticeComponent],
  templateUrl: './my-rides.component.html',
})
export class MyRidesComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly networkStatus = inject(NetworkStatusService);
  private readonly rideService = inject(RideService);
  private readonly rideRequestService = inject(RideRequestService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly isOffline = this.networkStatus.isOffline;

  readonly currentUser = this.authService.currentUser;
  readonly activeTab = signal<RidesTab>('driver');
  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly ridePendingCancel = signal<Ride | null>(null);
  readonly affectedPassengersCount = signal(0);
  readonly cancelling = signal(false);
  readonly cancelError = signal<string | null>(null);

  readonly passengerLoading = signal(true);
  readonly passengerLoadError = signal<string | null>(null);
  readonly cancellingRequestId = signal<string | null>(null);
  readonly passengerActionError = signal<string | null>(null);
  readonly requestPendingCancel = signal<PassengerRideRequest | null>(null);

  readonly processingDriverRequest = signal<{ id: string; action: 'accept' | 'reject' } | null>(
    null,
  );
  readonly driverActionError = signal<string | null>(null);
  readonly pinInputs = signal<Record<string, string>>({});
  readonly validatingPinRequestId = signal<string | null>(null);
  readonly pinValidationErrors = signal<Record<string, string>>({});
  readonly processingRideAction = signal<{ id: string; action: 'start' | 'complete' } | null>(null);

  readonly myRides = this.rideService.myRides;
  readonly openRides = this.rideService.openRides;
  readonly inProgressRides = this.rideService.inProgressRides;
  readonly completedRides = this.rideService.completedRides;
  readonly cancelledRides = this.rideService.cancelledRides;
  readonly passengerRequests = this.rideRequestService.passengerRequests;
  readonly activePassengerRequests = computed(() =>
    this.passengerRequests().filter(
      (request) =>
        request.status === 'pending' ||
        (request.status === 'accepted' &&
          request.ride?.status !== 'completed' &&
          request.ride?.status !== 'cancelled'),
    ),
  );
  readonly completedPassengerRequests = computed(() =>
    this.passengerRequests().filter(
      (request) => request.status === 'accepted' && request.ride?.status === 'completed',
    ),
  );
  readonly historyPassengerRequests = computed(() =>
    this.passengerRequests().filter(
      (request) =>
        request.status === 'rejected' ||
        request.status === 'expired' ||
        request.status === 'cancelled' ||
        (request.status === 'accepted' && request.ride?.status === 'cancelled'),
    ),
  );
  readonly driverRequestsByRide = this.rideRequestService.driverRequestsByRide;

  constructor() {
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      const tab = params.get('tab');
      if (tab === 'passenger' || tab === 'driver') {
        this.activeTab.set(tab);
      }
    });
  }

  async ngOnInit(): Promise<void> {
    await Promise.all([this.loadDriverRides(), this.loadPassengerRequests()]);
  }

  private async loadDriverRides(): Promise<void> {
    this.loadError.set(null);
    try {
      await this.rideService.loadMyRides();
    } catch {
      if (this.myRides().length === 0) {
        this.loadError.set('Não foi possível carregar suas caronas. Tente novamente.');
      }
      return;
    } finally {
      this.loading.set(false);
    }

    await this.loadDriverRequestsForOpenRides();
  }

  private async loadDriverRequestsForOpenRides(): Promise<void> {
    const rides = this.openRides();
    await Promise.all(
      rides.map(async (ride) => {
        try {
          await this.rideRequestService.loadDriverRequests(ride);
        } catch (error: unknown) {
          if (!(error instanceof SessionExpiredError)) {
            this.driverActionError.set(
              'Não foi possível carregar as solicitações pendentes. Tente novamente.',
            );
          }
        }
      }),
    );
  }

  private async loadPassengerRequests(): Promise<void> {
    this.passengerLoadError.set(null);
    try {
      await this.rideRequestService.loadPassengerRequests();
    } catch (error: unknown) {
      if (!(error instanceof SessionExpiredError) && this.passengerRequests().length === 0) {
        this.passengerLoadError.set(
          'Não foi possível carregar suas solicitações. Tente novamente.',
        );
      }
    } finally {
      this.passengerLoading.set(false);
    }
  }

  async logout(): Promise<void> {
    await this.authService.logout();
    await this.router.navigateByUrl('/login');
  }

  selectTab(tab: RidesTab): void {
    this.activeTab.set(tab);
    if (tab === 'passenger') {
      void this.loadPassengerRequests();
    }
  }

  async requestCancel(ride: Ride): Promise<void> {
    if (this.isOffline()) {
      return;
    }

    this.cancelError.set(null);
    this.affectedPassengersCount.set(0);

    try {
      const count = await this.rideService.countAffectedPassengers(ride.id);
      this.affectedPassengersCount.set(count);
      this.ridePendingCancel.set(ride);
    } catch (error: unknown) {
      if (error instanceof SessionExpiredError) {
        return;
      }

      if (error instanceof Error && error.message) {
        this.cancelError.set(error.message);
      } else {
        this.cancelError.set(
          'Não foi possível verificar os passageiros afetados. Tente novamente.',
        );
      }
    }
  }

  dismissCancel(): void {
    if (this.cancelling()) {
      return;
    }

    this.cancelError.set(null);
    this.affectedPassengersCount.set(0);
    this.ridePendingCancel.set(null);
  }

  async confirmCancel(): Promise<void> {
    const ride = this.ridePendingCancel();
    if (this.isOffline() || !ride || this.cancelling()) {
      return;
    }

    this.cancelError.set(null);
    this.cancelling.set(true);

    try {
      await this.rideService.cancelRide(ride.id);
      this.affectedPassengersCount.set(0);
      this.ridePendingCancel.set(null);
    } catch (error: unknown) {
      if (error instanceof SessionExpiredError) {
        return;
      }

      if (this.networkStatus.isNetworkFailure(error)) {
        this.cancelError.set(OFFLINE_ACTION_ERROR_MESSAGE);
        return;
      }

      if (error instanceof Error && error.message) {
        this.cancelError.set(error.message);
      } else {
        this.cancelError.set('Não foi possível cancelar a carona. Tente novamente.');
      }
    } finally {
      this.cancelling.set(false);
    }
  }

  isPassengerRequestInProgress(request: PassengerRideRequest): boolean {
    return (
      request.status === 'accepted' &&
      (Boolean(request.validated_at) || request.ride?.status === 'in_progress')
    );
  }

  getPinCode(request: PassengerRideRequest): string | null {
    if (request.pin_code) {
      return request.pin_code;
    }
    const pinRecord = Array.isArray(request.pin) ? request.pin[0] : request.pin;
    return pinRecord?.pin_code ?? null;
  }

  async cancelPendingRequest(request: PassengerRideRequest): Promise<void> {
    if (this.isOffline() || this.cancellingRequestId() !== null) {
      return;
    }
    await this.executeCancelRequest(request);
  }

  requestPassengerCancel(request: PassengerRideRequest): void {
    if (this.isOffline()) {
      return;
    }
    this.passengerActionError.set(null);
    this.requestPendingCancel.set(request);
  }

  dismissPassengerCancel(): void {
    if (this.cancellingRequestId() !== null) {
      return;
    }
    this.passengerActionError.set(null);
    this.requestPendingCancel.set(null);
  }

  async confirmPassengerCancel(): Promise<void> {
    const request = this.requestPendingCancel();
    if (this.isOffline() || !request || this.cancellingRequestId() !== null) {
      return;
    }
    const cancelled = await this.executeCancelRequest(request);
    if (cancelled) {
      this.requestPendingCancel.set(null);
    }
  }

  private async executeCancelRequest(request: PassengerRideRequest): Promise<boolean> {
    this.passengerActionError.set(null);
    this.cancellingRequestId.set(request.id);

    try {
      await this.rideRequestService.cancelRequest(request);
      return true;
    } catch (error: unknown) {
      if (error instanceof SessionExpiredError) {
        return false;
      }

      if (this.networkStatus.isNetworkFailure(error)) {
        this.passengerActionError.set(OFFLINE_ACTION_ERROR_MESSAGE);
        return false;
      }

      if (error instanceof Error && error.message) {
        this.passengerActionError.set(error.message);
      } else {
        this.passengerActionError.set('Não foi possível cancelar a solicitação. Tente novamente.');
      }
      return false;
    } finally {
      this.cancellingRequestId.set(null);
    }
  }

  pendingRequestsForRide(rideId: string): DriverRideRequest[] {
    return this.requestsByStatus(rideId, 'pending');
  }

  acceptedRequestsForRide(rideId: string): DriverRideRequest[] {
    return this.requestsByStatus(rideId, 'accepted');
  }

  private requestsByStatus(
    rideId: string,
    status: DriverRideRequest['status'],
  ): DriverRideRequest[] {
    return (this.driverRequestsByRide()[rideId] ?? []).filter(
      (request) => request.status === status,
    );
  }

  hasValidatedPassenger(rideId: string): boolean {
    return this.acceptedRequestsForRide(rideId).some((request) => Boolean(request.validated_at));
  }

  getPinInput(requestId: string): string {
    return this.pinInputs()[requestId] ?? '';
  }

  isPinValidFormat(requestId: string): boolean {
    return /^\d{4}$/.test(this.getPinInput(requestId).trim());
  }

  onPinInput(requestId: string, event: Event): void {
    const input = event.target as HTMLInputElement;
    const sanitized = input.value.replace(/\D/g, '').slice(0, 4);
    input.value = sanitized;

    this.pinInputs.update((current) => ({ ...current, [requestId]: sanitized }));
    this.clearPinValidationError(requestId);
  }

  async validatePin(request: DriverRideRequest, ride: Ride): Promise<void> {
    if (
      this.isOffline() ||
      this.validatingPinRequestId() !== null ||
      !this.isPinValidFormat(request.id)
    ) {
      return;
    }

    const pin = this.getPinInput(request.id).trim();
    this.driverActionError.set(null);
    this.clearPinValidationError(request.id);
    this.validatingPinRequestId.set(request.id);

    try {
      const isValid = await this.rideRequestService.validateBoardingPin(request.id, ride.id, pin);
      if (!isValid) {
        this.pinValidationErrors.update((current) => ({
          ...current,
          [request.id]: 'PIN inválido. Verifique o código com o passageiro',
        }));
        return;
      }

      this.pinInputs.update((current) => {
        const next = { ...current };
        delete next[request.id];
        return next;
      });
    } catch (error: unknown) {
      if (error instanceof SessionExpiredError) {
        return;
      }
      if (this.networkStatus.isNetworkFailure(error)) {
        this.driverActionError.set(OFFLINE_ACTION_ERROR_MESSAGE);
        return;
      }
      this.driverActionError.set(
        error instanceof Error && error.message
          ? error.message
          : 'Não foi possível validar o PIN. Tente novamente.',
      );
    } finally {
      this.validatingPinRequestId.set(null);
    }
  }

  async startRide(ride: Ride): Promise<void> {
    if (!this.hasValidatedPassenger(ride.id)) {
      return;
    }

    await this.executeRideLifecycleAction(
      ride.id,
      'start',
      'Não foi possível iniciar a carona. Tente novamente.',
      () => this.rideService.startRide(ride.id),
    );
  }

  async completeRide(ride: Ride): Promise<void> {
    await this.executeRideLifecycleAction(
      ride.id,
      'complete',
      'Não foi possível finalizar a carona. Tente novamente.',
      () => this.rideService.completeRide(ride.id),
    );
  }

  private clearPinValidationError(requestId: string): void {
    this.pinValidationErrors.update((current) => {
      if (!(requestId in current)) {
        return current;
      }
      const next = { ...current };
      delete next[requestId];
      return next;
    });
  }

  private async executeRideLifecycleAction(
    rideId: string,
    action: 'start' | 'complete',
    fallbackMessage: string,
    operation: () => Promise<unknown>,
  ): Promise<void> {
    if (this.isOffline() || this.processingRideAction() !== null) {
      return;
    }

    this.driverActionError.set(null);
    this.processingRideAction.set({ id: rideId, action });

    try {
      await operation();
    } catch (error: unknown) {
      if (error instanceof SessionExpiredError) {
        return;
      }

      if (this.networkStatus.isNetworkFailure(error)) {
        this.driverActionError.set(OFFLINE_ACTION_ERROR_MESSAGE);
        return;
      }

      this.driverActionError.set(
        error instanceof Error && error.message ? error.message : fallbackMessage,
      );
    } finally {
      this.processingRideAction.set(null);
    }
  }

  async acceptRequest(request: DriverRideRequest, ride: Ride): Promise<void> {
    await this.executeDriverRequestAction(
      request.id,
      'accept',
      'Não foi possível aceitar a solicitação. Tente novamente.',
      async () => {
        await this.rideRequestService.acceptRequest(request.id, ride);
        await this.rideService.loadMyRides();
      },
    );
  }

  async rejectRequest(request: DriverRideRequest, ride: Ride): Promise<void> {
    await this.executeDriverRequestAction(
      request.id,
      'reject',
      'Não foi possível recusar a solicitação. Tente novamente.',
      async () => {
        await this.rideRequestService.rejectRequest(request.id, ride);
      },
    );
  }

  private async executeDriverRequestAction(
    requestId: string,
    action: 'accept' | 'reject',
    fallbackMessage: string,
    operation: () => Promise<void>,
  ): Promise<void> {
    if (this.isOffline() || this.processingDriverRequest() !== null) {
      return;
    }

    this.driverActionError.set(null);
    this.processingDriverRequest.set({ id: requestId, action });

    try {
      await operation();
    } catch (error: unknown) {
      await this.handleDriverRequestError(error, fallbackMessage);
    } finally {
      this.processingDriverRequest.set(null);
    }
  }

  private async handleDriverRequestError(error: unknown, fallbackMessage: string): Promise<void> {
    if (error instanceof SessionExpiredError) {
      return;
    }

    if (this.networkStatus.isNetworkFailure(error)) {
      this.driverActionError.set(OFFLINE_ACTION_ERROR_MESSAGE);
      return;
    }

    const message = error instanceof Error && error.message ? error.message : fallbackMessage;
    this.driverActionError.set(message);

    if (message === 'Esta carona não possui mais vagas disponíveis') {
      try {
        await this.rideService.loadMyRides();
        await this.loadDriverRequestsForOpenRides();
      } catch {
        // Mantém a mensagem principal de indisponibilidade de vagas
      }
    }
  }
}
