import { DatePipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RideService } from '../../../../core/services/ride.service';

type RidesTab = 'driver' | 'passenger';

@Component({
  selector: 'app-my-rides',
  imports: [DatePipe, RouterLink],
  templateUrl: './my-rides.component.html',
})
export class MyRidesComponent implements OnInit {
  private readonly rideService = inject(RideService);

  readonly activeTab = signal<RidesTab>('driver');
  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);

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

  selectTab(tab: RidesTab): void {
    this.activeTab.set(tab);
  }
}
