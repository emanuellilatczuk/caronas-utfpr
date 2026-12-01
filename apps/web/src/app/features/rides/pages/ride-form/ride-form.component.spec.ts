import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { vi } from 'vitest';
import { Ride } from '../../../../core/models/ride.model';
import { VehicleWithLock } from '../../../../core/models/vehicle.model';
import { RideService } from '../../../../core/services/ride.service';
import { VehicleService } from '../../../../core/services/vehicle.service';
import { RideFormComponent } from './ride-form.component';

describe('RideFormComponent', () => {
  let fixture: ComponentFixture<RideFormComponent>;
  let router: Router;
  let createRideMock: ReturnType<typeof vi.fn>;
  let getVehiclesMock: ReturnType<typeof vi.fn>;
  let vehiclesSignal: ReturnType<typeof signal<VehicleWithLock[]>>;

  const mockVehicle: VehicleWithLock = {
    id: 'veh-1',
    user_id: 'driver-1',
    brand_model: 'Fiat Uno',
    color: 'Branco',
    plate: 'ABC1D23',
    seats: 4,
    created_at: '2026-01-01T00:00:00.000Z',
    hasActiveRides: false,
  };

  const createdRide: Ride = {
    id: 'ride-1',
    driver_id: 'driver-1',
    vehicle_id: 'veh-1',
    origin: 'UTFPR Campus',
    destination: 'Terminal Central',
    meeting_point: 'Portaria Principal',
    departure_time: '2099-05-10T09:00:00.000Z',
    total_seats: 3,
    available_seats: 3,
    women_only: false,
    status: 'open',
    created_at: '2026-01-01T00:00:00.000Z',
  };

  beforeEach(async () => {
    vehiclesSignal = signal<VehicleWithLock[]>([mockVehicle]);
    getVehiclesMock = vi.fn().mockResolvedValue([mockVehicle]);
    createRideMock = vi.fn().mockResolvedValue(createdRide);

    await TestBed.configureTestingModule({
      imports: [RideFormComponent],
      providers: [
        provideRouter([]),
        {
          provide: VehicleService,
          useValue: {
            vehicles: vehiclesSignal.asReadonly(),
            getVehicles: getVehiclesMock,
          },
        },
        {
          provide: RideService,
          useValue: {
            createRide: createRideMock,
          },
        },
      ],
    }).compileComponents();

    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);

    fixture = TestBed.createComponent(RideFormComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  function setInputValue(testId: string, value: string): void {
    const input = fixture.nativeElement.querySelector(
      `[data-testid="${testId}"]`,
    ) as HTMLInputElement | HTMLSelectElement;
    input.value = value;
    input.dispatchEvent(new Event(input.tagName === 'SELECT' ? 'change' : 'input'));
    input.dispatchEvent(new Event('blur'));
  }

  it('envia o formulário válido para RideService.createRide e navega para /rides (CA1)', async () => {
    setInputValue('origin', 'UTFPR Campus');
    setInputValue('destination', 'Terminal Central');
    setInputValue('meeting-point', 'Portaria Principal');
    setInputValue('departure-time', '2099-05-10T09:00');
    setInputValue('total-seats', '3');
    setInputValue('vehicle-id', 'veh-1');
    fixture.detectChanges();

    const form = fixture.nativeElement.querySelector('[data-testid="ride-form"]') as HTMLFormElement;
    form.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    fixture.detectChanges();

    expect(createRideMock).toHaveBeenCalledWith({
      origin: 'UTFPR Campus',
      destination: 'Terminal Central',
      meeting_point: 'Portaria Principal',
      departure_time: '2099-05-10T09:00',
      total_seats: 3,
      vehicle_id: 'veh-1',
    });
    expect(router.navigateByUrl).toHaveBeenCalledWith('/rides');
  });

  it('não exibe nenhum campo de valor, tarifa ou forma de pagamento no formulário (CA2)', () => {
    const form = fixture.nativeElement.querySelector('[data-testid="ride-form"]') as HTMLFormElement;
    const fields = Array.from(form.querySelectorAll('input, select, textarea')) as HTMLElement[];

    expect(fields.length).toBeGreaterThan(0);

    for (const field of fields) {
      const descriptor = [
        field.getAttribute('name'),
        field.getAttribute('id'),
        field.getAttribute('formControlName'),
        field.getAttribute('placeholder'),
        field.getAttribute('aria-label'),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      expect(descriptor).not.toMatch(/price|valor|tarifa|pagamento|payment|fare|dinheiro|pix/);
    }

    const text = (form.textContent ?? '').toLowerCase();
    expect(text).not.toMatch(/\b(valor|tarifa|preço|pagamento|pix)\b/);
  });
});
