import { DatePipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Ride } from '../../../../core/models/ride.model';
import { AuthService } from '../../../../core/services/auth.service';
import { RideService, SessionExpiredError } from '../../../../core/services/ride.service';
import { BottomNavbarComponent } from '../../../../shared/components/bottom-navbar/bottom-navbar.component';

type RidesTab = 'driver' | 'passenger';

@Component({
  selector: 'app-my-rides',
  imports: [DatePipe, RouterLink, BottomNavbarComponent],
  templateUrl: './my-rides.component.html',
})
export class MyRidesComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly rideService = inject(RideService);
  private readonly router = inject(Router);

  readonly currentUser = this.authService.currentUser;
  readonly activeTab = signal<RidesTab>('driver');
  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly ridePendingCancel = signal<Ride | null>(null);
  readonly affectedPassengersCount = signal(0);
  readonly cancelling = signal(false);
  readonly cancelError = signal<string | null>(null);

  readonly myRides = this.rideService.myRides;
  readonly openRides = this.rideService.openRides;
  readonly completedRides = this.rideService.completedRides;
  readonly cancelledRides = this.rideService.cancelledRides;

  async ngOnInit(): Promise<void> {
    try {
      await this.rideService.loadMyRides();
    } catch {
      this.loadError.set('Não foi possível carregar suas caronas. Tente novamente.');
    } finally {
      this.loading.set(false);
    }
  }

  async logout(): Promise<void> {
    await this.authService.logout();
    await this.router.navigateByUrl('/login');
  }

  selectTab(tab: RidesTab): void {
    this.activeTab.set(tab);
  }

  async requestCancel(ride: Ride): Promise<void> {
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
    if (!ride || this.cancelling()) {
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

      if (error instanceof Error && error.message) {
        this.cancelError.set(error.message);
      } else {
        this.cancelError.set('Não foi possível cancelar a carona. Tente novamente.');
      }
    } finally {
      this.cancelling.set(false);
    }
  }
}
