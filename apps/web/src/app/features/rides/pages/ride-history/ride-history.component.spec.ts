import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../../../environments/environment';
import { Ride } from '../../../../core/models/ride.model';
import { User } from '../../../../core/models/user.model';
import { VehicleWithLock } from '../../../../core/models/vehicle.model';
import { AuthService } from '../../../../core/services/auth.service';
import { RideService } from '../../../../core/services/ride.service';
import { VehicleService } from '../../../../core/services/vehicle.service';
import { RideHistoryComponent } from './ride-history.component';

describe('RideHistoryComponent', () => {
  let fixture: ComponentFixture<RideHistoryComponent>;
  let httpTesting: HttpTestingController;
  let currentUserSignal: ReturnType<typeof signal<User | null>>;

  const makeUser = (id = 'driver-1'): User => ({
    id,
    name: 'Motorista Teste',
    email: `${id}@alunos.utfpr.edu.br`,
    gender: 'female',
    created_at: '2026-01-01T00:00:00.000Z',
  });

  const makeRide = (id: string, overrides: Partial<Ride> = {}): Ride => ({
    id,
    driver_id: 'driver-1',
    vehicle_id: 'veh-1',
    origin: 'UTFPR Campus',
    destination: 'Terminal Central',
    meeting_point: 'Portaria Principal',
    departure_time: '2025-05-10T12:00:00.000Z',
    total_seats: 4,
    available_seats: 3,
    women_only: false,
    status: 'completed',
    created_at: '2025-01-01T00:00:00.000Z',
    ...overrides,
  });

  beforeEach(async () => {
    currentUserSignal = signal<User | null>(makeUser('driver-1'));

    await TestBed.configureTestingModule({
      imports: [RideHistoryComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        RideService,
        {
          provide: AuthService,
          useValue: {
            currentUser: () => currentUserSignal(),
          },
        },
        {
          provide: VehicleService,
          useValue: {
            vehicles: signal<VehicleWithLock[]>([]).asReadonly(),
            getVehicles: async () => [],
          },
        },
      ],
    }).compileComponents();

    httpTesting = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(RideHistoryComponent);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  function flushRides(rides: Ride[]): void {
    const restUrl = `${environment.supabaseUrl}/rest/v1`;
    httpTesting.expectOne(`${restUrl}/rides?select=*`).flush(rides);
    httpTesting
      .expectOne(`${restUrl}/users?select=*`)
      .flush([makeUser('driver-1'), makeUser('driver-2')]);
    httpTesting
      .expectOne(`${restUrl}/vehicles?select=*`)
      .flush([{ id: 'veh-1', brand_model: 'Toyota Corolla', color: 'Prata' }]);
    httpTesting.expectOne(`${restUrl}/reviews?select=*`).flush([]);
  }

  it('lista apenas caronas completed e cancelled do motorista logado, ordenadas da mais recente para a mais antiga (CA5)', async () => {
    // TODO #4: transição para completed será implementada na US05 (#4); aqui usamos dado de seed.
    const rides: Ride[] = [
      makeRide('open-ride', {
        origin: 'Aberta Ignorada',
        status: 'open',
        departure_time: '2099-05-10T10:00:00.000Z',
      }),
      makeRide('in-progress-ride', {
        origin: 'Em Andamento Ignorada',
        status: 'in_progress',
        departure_time: '2025-06-01T10:00:00.000Z',
      }),
      makeRide('other-driver-ride', {
        driver_id: 'driver-2',
        origin: 'Outro Motorista Ignorado',
        status: 'completed',
        departure_time: '2025-07-01T10:00:00.000Z',
      }),
      makeRide('completed-old', {
        origin: 'Origem Antiga',
        destination: 'Destino Antigo',
        status: 'completed',
        departure_time: '2025-01-10T08:00:00.000Z',
      }),
      makeRide('cancelled-newest', {
        origin: 'Origem Mais Recente',
        destination: 'Destino Mais Recente',
        status: 'cancelled',
        departure_time: '2025-04-20T18:00:00.000Z',
      }),
      makeRide('completed-middle', {
        origin: 'Origem Intermediária',
        destination: 'Destino Intermediário',
        status: 'completed',
        departure_time: '2025-03-15T12:00:00.000Z',
      }),
    ];

    fixture.detectChanges();
    flushRides(rides);
    await new Promise((resolve) => setTimeout(resolve, 0));
    await fixture.whenStable();
    fixture.detectChanges();

    const cards = Array.from(
      fixture.nativeElement.querySelectorAll('[data-testid="history-ride-card"]'),
    ) as HTMLElement[];

    expect(cards.length).toBe(3);
    expect(cards[0].textContent).toContain('Origem Mais Recente');
    expect(cards[0].textContent).toContain('Cancelada');
    expect(cards[1].textContent).toContain('Origem Intermediária');
    expect(cards[1].textContent).toContain('Concluída');
    expect(cards[2].textContent).toContain('Origem Antiga');
    expect(cards[2].textContent).toContain('Concluída');

    const text = fixture.nativeElement.textContent as string;
    expect(text).not.toContain('Aberta Ignorada');
    expect(text).not.toContain('Em Andamento Ignorada');
    expect(text).not.toContain('Outro Motorista Ignorado');
  });

  it('exibe estado vazio quando não há caronas concluídas ou canceladas', async () => {
    fixture.detectChanges();
    flushRides([
      makeRide('open-only', {
        status: 'open',
        departure_time: '2099-05-10T10:00:00.000Z',
      }),
    ]);
    await new Promise((resolve) => setTimeout(resolve, 0));
    await fixture.whenStable();
    fixture.detectChanges();

    const empty = fixture.nativeElement.querySelector('[data-testid="empty-history"]');
    expect(empty).toBeTruthy();
    expect(fixture.nativeElement.querySelectorAll('[data-testid="history-ride-card"]').length).toBe(
      0,
    );
  });

  it('exibe mensagem de erro quando o carregamento falha', async () => {
    const restUrl = `${environment.supabaseUrl}/rest/v1`;
    fixture.detectChanges();
    httpTesting
      .expectOne(`${restUrl}/rides?select=*`)
      .flush({ message: 'Server Error' }, { status: 500, statusText: 'Internal Server Error' });
    httpTesting.expectOne(`${restUrl}/users?select=*`);
    httpTesting.expectOne(`${restUrl}/vehicles?select=*`);
    httpTesting.expectOne(`${restUrl}/reviews?select=*`);
    await new Promise((resolve) => setTimeout(resolve, 0));
    await fixture.whenStable();
    fixture.detectChanges();

    const alert = fixture.nativeElement.querySelector('[role="alert"]') as HTMLElement;
    expect(alert).toBeTruthy();
    expect(alert.textContent).toContain('Não foi possível carregar o histórico de caronas');
  });
});
