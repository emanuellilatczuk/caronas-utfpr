import { DatePipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RideService } from '../../../../core/services/ride.service';

@Component({
  selector: 'app-ride-history',
  imports: [DatePipe, RouterLink],
  templateUrl: './ride-history.component.html',
})
export class RideHistoryComponent implements OnInit {
  private readonly rideService = inject(RideService);

  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly history = this.rideService.history;

  async ngOnInit(): Promise<void> {
    try {
      await this.rideService.loadMyRides();
    } catch {
      this.loadError.set('Não foi possível carregar o histórico de caronas. Tente novamente.');
    } finally {
      this.loading.set(false);
    }
  }
}
