import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { vi } from 'vitest';
import { appConfig } from '../../../../app.config';
import { VehicleWithLock } from '../../../../core/models/vehicle.model';
import { AuthService } from '../../../../core/services/auth.service';
import { VehicleService } from '../../../../core/services/vehicle.service';
import { VehiclesComponent } from './vehicles.component';

describe('VehiclesComponent', () => {
  let fixture: ComponentFixture<VehiclesComponent>;
  let vehiclesSignal: ReturnType<typeof signal<VehicleWithLock[]>>;
  let getVehiclesMock: ReturnType<typeof vi.fn>;
  let isAuthenticatedSignal: ReturnType<typeof signal<boolean>>;

  const mockVehicles: VehicleWithLock[] = [
    {
      id: 'veh-1',
      user_id: 'user-1',
      brand_model: 'Fiat Uno',
      color: 'Branco',
      plate: 'ABC1D23',
      seats: 4,
      created_at: '2026-01-01T00:00:00.000Z',
      hasActiveRides: false,
    },
    {
      id: 'veh-2',
      user_id: 'user-1',
      brand_model: 'Honda Civic',
      color: 'Prata',
      plate: 'XYZ9876',
      seats: 3,
      created_at: '2026-01-02T00:00:00.000Z',
      hasActiveRides: true,
    },
  ];

  beforeEach(async () => {
    vehiclesSignal = signal<VehicleWithLock[]>([]);
    isAuthenticatedSignal = signal<boolean>(true);
    getVehiclesMock = vi.fn().mockImplementation(async () => {
      return vehiclesSignal();
    });

    await TestBed.configureTestingModule({
      imports: [VehiclesComponent],
      providers: [
        ...appConfig.providers,
        {
          provide: AuthService,
          useValue: {
            currentUser: signal({
              id: 'user-1',
              name: 'Maria da Silva',
              email: 'maria@utfpr.edu.br',
              gender: 'female',
              created_at: '2026-01-01',
            }),
            isAuthenticated: isAuthenticatedSignal,
            ensureSessionRestored: vi.fn().mockResolvedValue(undefined),
          },
        },
        {
          provide: VehicleService,
          useValue: {
            vehicles: vehiclesSignal.asReadonly(),
            getVehicles: getVehiclesMock,
          },
        },
      ],
    }).compileComponents();
  });

  it('exibe o título "Cadastrar Veículo", link de voltar para /profile e a seção "Meus Veículos"', async () => {
    fixture = TestBed.createComponent(VehiclesComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const heading = fixture.nativeElement.querySelector('h1') as HTMLElement;
    const sectionHeading = fixture.nativeElement.querySelector(
      '[data-testid="vehicles-list-title"]',
    ) as HTMLElement;
    const backLink = fixture.nativeElement.querySelector(
      '[data-testid="back-to-profile"]',
    ) as HTMLAnchorElement;

    expect(heading?.textContent).toContain('Cadastrar Veículo');
    expect(sectionHeading?.textContent).toContain('Meus Veículos');
    expect(backLink).toBeTruthy();
    expect(backLink.getAttribute('href')).toBe('/profile');
  });

  it('exibe a lista completa de veículos com marca e modelo, cor, placa e vagas disponíveis na seção "Meus Veículos" (CA2)', async () => {
    vehiclesSignal.set(mockVehicles);

    fixture = TestBed.createComponent(VehiclesComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const cards = fixture.nativeElement.querySelectorAll(
      '[data-testid="vehicle-card"]',
    ) as NodeListOf<HTMLElement>;

    expect(getVehiclesMock).toHaveBeenCalledTimes(1);
    expect(cards.length).toBe(2);

    expect(cards[0].textContent).toContain('Fiat Uno');
    expect(cards[0].textContent).toContain('Branco');
    expect(cards[0].textContent).toContain('ABC1D23');
    expect(cards[0].textContent).toContain('4');

    expect(cards[1].textContent).toContain('Honda Civic');
    expect(cards[1].textContent).toContain('Prata');
    expect(cards[1].textContent).toContain('XYZ9876');
    expect(cards[1].textContent).toContain('3');

    expect(fixture.nativeElement.querySelector('[data-testid="vehicles-empty"]')).toBeNull();
  });

  it('exibe estado vazio com aviso amigável e sem botão de ação adicional quando não há veículos cadastrados (CA2)', async () => {
    vehiclesSignal.set([]);

    fixture = TestBed.createComponent(VehiclesComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const emptyState = fixture.nativeElement.querySelector(
      '[data-testid="vehicles-empty"]',
    ) as HTMLElement;

    expect(emptyState).toBeTruthy();
    expect(emptyState.textContent).toContain('Você ainda não possui veículos cadastrados');
    expect(emptyState.querySelector('button')).toBeNull();
    expect(emptyState.querySelector('a')).toBeNull();
  });

  it('exibe mensagem de erro amigável quando falha ao carregar os veículos', async () => {
    getVehiclesMock.mockRejectedValueOnce(new Error('Falha de rede'));

    fixture = TestBed.createComponent(VehiclesComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const errorEl = fixture.nativeElement.querySelector(
      '[data-testid="vehicles-error"]',
    ) as HTMLElement;

    expect(errorEl).toBeTruthy();
    expect(errorEl.textContent?.trim().length).toBeGreaterThan(0);
  });

  it('redireciona para /login quando a sessão expira ao acessar /profile/vehicles (CA10)', async () => {
    isAuthenticatedSignal.set(false);

    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/profile/vehicles');
    await harness.fixture.whenStable();

    expect(TestBed.inject(Router).url).toBe('/login?returnUrl=%2Fprofile%2Fvehicles');
  });
});
