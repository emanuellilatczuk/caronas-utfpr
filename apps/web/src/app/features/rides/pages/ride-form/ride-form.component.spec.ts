import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { vi } from 'vitest';
import { VehicleWithLock } from '../../../../core/models/vehicle.model';
import { AuthService } from '../../../../core/services/auth.service';
import { RideService } from '../../../../core/services/ride.service';
import { VehicleService } from '../../../../core/services/vehicle.service';
import { RideFormComponent } from './ride-form.component';

describe('RideFormComponent', () => {
  let fixture: ComponentFixture<RideFormComponent>;
  let createRideMock: ReturnType<typeof vi.fn>;
  let router: Router;

  const vehicles: VehicleWithLock[] = [
    {
      id: 'veh-1',
      user_id: 'driver-female',
      brand_model: 'Fiat Uno',
      color: 'Branco',
      plate: 'ABC1D23',
      seats: 4,
      created_at: '2026-01-01T00:00:00.000Z',
      hasActiveRides: false,
    },
  ];

  beforeEach(async () => {
    createRideMock = vi.fn().mockResolvedValue({ id: 'ride-new' });
    const vehiclesSignal = signal<VehicleWithLock[]>(vehicles);

    await TestBed.configureTestingModule({
      imports: [RideFormComponent],
      providers: [
        provideRouter([]),
        { provide: RideService, useValue: { createRide: createRideMock } },
        {
          provide: VehicleService,
          useValue: {
            vehicles: vehiclesSignal.asReadonly(),
            getVehicles: vi.fn().mockResolvedValue(vehicles),
          },
        },
        {
          provide: AuthService,
          useValue: {
            currentUser: signal({
              id: 'driver-female',
              name: 'Ana',
              email: 'ana@alunos.utfpr.edu.br',
              gender: 'female',
              created_at: '2026-01-01T00:00:00.000Z',
            }).asReadonly(),
          },
        },
      ],
    }).compileComponents();

    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture = TestBed.createComponent(RideFormComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  function fillValidForm() {
    fixture.componentInstance.form.setValue({
      origin: 'UTFPR Centro',
      destination: 'Jardim das Flores',
      meeting_point: 'Entrada principal',
      departure_time: '2099-05-10T09:00',
      total_seats: 3,
      vehicle_id: 'veh-1',
      women_only: false,
    });
    fixture.detectChanges();
  }

  it('deve publicar a carona com os dados do formulário e navegar para /rides', async () => {
    fillValidForm();
    const button: HTMLButtonElement = fixture.nativeElement.querySelector('#publish-ride-button');
    expect(button.disabled).toBe(false);

    button.click();
    await fixture.whenStable();

    expect(createRideMock).toHaveBeenCalledWith({
      origin: 'UTFPR Centro',
      destination: 'Jardim das Flores',
      meeting_point: 'Entrada principal',
      departure_time: '2099-05-10T09:00',
      total_seats: 3,
      vehicle_id: 'veh-1',
      women_only: false,
    });
    expect(router.navigate).toHaveBeenCalledWith(['/rides']);
  });

  it('deve listar os veículos do motorista para seleção', () => {
    const options = fixture.nativeElement.querySelectorAll('#ride-vehicle option[value="veh-1"]');
    expect(options.length).toBe(1);
  });

  it('não deve exibir campo de valor, tarifa ou forma de pagamento (RN21)', () => {
    const html: string = fixture.nativeElement.innerHTML.toLowerCase();
    expect(html).not.toMatch(/price|fare|payment|valor|tarifa|pagamento|r\$/);
    const controls = Object.keys(fixture.componentInstance.form.controls).join(' ');
    expect(controls).not.toMatch(/price|fare|payment/i);
  });
});
