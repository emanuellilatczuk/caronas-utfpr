import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { vi } from 'vitest';
import { environment } from '../../../../../environments/environment';
import { errorInterceptor } from '../../../../core/interceptors/error.interceptor';
import { Ride } from '../../../../core/models/ride.model';
import { Gender, User } from '../../../../core/models/user.model';
import { VehicleWithLock } from '../../../../core/models/vehicle.model';
import { AuthService } from '../../../../core/services/auth.service';
import { RideService } from '../../../../core/services/ride.service';
import { VehicleService } from '../../../../core/services/vehicle.service';
import { RideFormComponent } from './ride-form.component';

function setFieldValue(
  fixture: ComponentFixture<RideFormComponent>,
  testId: string,
  value: string,
): void {
  const input = fixture.nativeElement.querySelector(
    `[data-testid="${testId}"]`,
  ) as HTMLInputElement | HTMLSelectElement;
  input.value = value;
  input.dispatchEvent(new Event(input.tagName === 'SELECT' ? 'change' : 'input'));
  input.dispatchEvent(new Event('blur'));
}

describe('RideFormComponent', () => {
  let fixture: ComponentFixture<RideFormComponent>;
  let router: Router;
  let createRideMock: ReturnType<typeof vi.fn>;
  let getVehiclesMock: ReturnType<typeof vi.fn>;
  let vehiclesSignal: ReturnType<typeof signal<VehicleWithLock[]>>;
  let currentUserSignal: ReturnType<typeof signal<User | null>>;

  const makeUser = (gender: Gender): User => ({
    id: 'driver-1',
    name: 'Motorista Teste',
    email: 'motorista@alunos.utfpr.edu.br',
    gender,
    created_at: '2026-01-01T00:00:00.000Z',
  });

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
    meeting_point: '',
    departure_time: '2099-05-10T09:00:00.000Z',
    total_seats: 3,
    available_seats: 3,
    women_only: false,
    status: 'open',
    created_at: '2026-01-01T00:00:00.000Z',
  };

  beforeEach(async () => {
    vehiclesSignal = signal<VehicleWithLock[]>([mockVehicle]);
    currentUserSignal = signal<User | null>(makeUser('female'));
    getVehiclesMock = vi.fn().mockResolvedValue([mockVehicle]);
    createRideMock = vi.fn().mockResolvedValue(createdRide);

    await TestBed.configureTestingModule({
      imports: [RideFormComponent],
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            currentUser: currentUserSignal.asReadonly(),
          },
        },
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
    setFieldValue(fixture, testId, value);
  }

  it('envia o formulário válido para RideService.createRide e navega para /rides (CA1)', async () => {
    setInputValue('origin', 'UTFPR Campus');
    setInputValue('destination', 'Terminal Central');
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
      meeting_point: '',
      departure_time: '2099-05-10T09:00',
      total_seats: 3,
      vehicle_id: 'veh-1',
      women_only: false,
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

  it('não exibe mensagens de erro antes da interação e mantém Publicar desabilitado (CA11)', () => {
    const alerts = fixture.nativeElement.querySelectorAll('[role="alert"]');
    expect(alerts.length).toBe(0);

    const submitButton = fixture.nativeElement.querySelector(
      '[data-testid="submit-ride"]',
    ) as HTMLButtonElement;
    expect(submitButton.disabled).toBe(true);
  });

  it('exibe mensagem em português após blur em campos obrigatórios inválidos e mantém Publicar desabilitado (CA10, CA11)', () => {
    for (const testId of ['origin', 'destination', 'departure-time', 'total-seats', 'vehicle-id']) {
      const el = fixture.nativeElement.querySelector(`[data-testid="${testId}"]`) as HTMLElement;
      el.dispatchEvent(new Event('blur'));
    }
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent ?? '';
    expect(text).toContain('Informe a origem');
    expect(text).toContain('Informe o destino');
    expect(text).toContain('Informe a data e o horário da carona');
    expect(text).toContain('Informe o número de vagas');
    expect(text).toContain('Selecione um veículo cadastrado');

    const submitButton = fixture.nativeElement.querySelector(
      '[data-testid="submit-ride"]',
    ) as HTMLButtonElement;
    expect(submitButton.disabled).toBe(true);
  });

  it('exibe mensagens de comprimento para origem e destino com menos de 3 caracteres após trim (CA11)', () => {
    setInputValue('origin', '  ab  ');
    setInputValue('destination', '  xy  ');
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent ?? '';
    expect(text).toContain('A origem deve ter entre 3 e 120 caracteres');
    expect(text).toContain('O destino deve ter entre 3 e 120 caracteres');
  });

  it('exibe erro para data e horário no passado e mantém Publicar desabilitado (CA8)', () => {
    setInputValue('origin', 'UTFPR Campus');
    setInputValue('destination', 'Terminal Central');
    setInputValue('departure-time', '2020-05-10T09:00');
    setInputValue('total-seats', '2');
    setInputValue('vehicle-id', 'veh-1');
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent ?? '';
    expect(text).toContain('A data e o horário da carona devem ser futuros');

    const submitButton = fixture.nativeElement.querySelector(
      '[data-testid="submit-ride"]',
    ) as HTMLButtonElement;
    expect(submitButton.disabled).toBe(true);
  });

  it('exibe erro para vagas fora de 1–6 e mantém Publicar desabilitado (CA9)', () => {
    setInputValue('origin', 'UTFPR Campus');
    setInputValue('destination', 'Terminal Central');
    setInputValue('departure-time', '2099-05-10T09:00');
    setInputValue('vehicle-id', 'veh-1');

    setInputValue('total-seats', '0');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent ?? '').toContain(
      'O número de vagas deve ser de no mínimo 1 e no máximo 6',
    );

    const submitButton = fixture.nativeElement.querySelector(
      '[data-testid="submit-ride"]',
    ) as HTMLButtonElement;
    expect(submitButton.disabled).toBe(true);

    setInputValue('total-seats', '7');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent ?? '').toContain(
      'O número de vagas deve ser de no mínimo 1 e no máximo 6',
    );
    expect(submitButton.disabled).toBe(true);
  });

  it('exibe erro quando vagas excedem os assentos do veículo selecionado e mantém Publicar desabilitado (CA9)', () => {
    vehiclesSignal.set([{ ...mockVehicle, seats: 2 }]);

    setInputValue('origin', 'UTFPR Campus');
    setInputValue('destination', 'Terminal Central');
    setInputValue('departure-time', '2099-05-10T09:00');
    setInputValue('vehicle-id', 'veh-1');
    setInputValue('total-seats', '3');
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent ?? '').toContain(
      'O número de vagas não pode exceder os assentos do veículo selecionado',
    );

    const submitButton = fixture.nativeElement.querySelector(
      '[data-testid="submit-ride"]',
    ) as HTMLButtonElement;
    expect(submitButton.disabled).toBe(true);
  });

  it('não exibe o formulário e mostra aviso com link para /profile/vehicles quando não há veículos cadastrados (CA10)', async () => {
    vehiclesSignal.set([]);
    getVehiclesMock.mockResolvedValue([]);

    const emptyFixture = TestBed.createComponent(RideFormComponent);
    emptyFixture.detectChanges();
    await emptyFixture.whenStable();
    emptyFixture.detectChanges();

    const form = emptyFixture.nativeElement.querySelector('[data-testid="ride-form"]');
    expect(form).toBeNull();

    const notice = emptyFixture.nativeElement.querySelector('[data-testid="no-vehicles-notice"]');
    expect(notice).not.toBeNull();
    expect(notice.textContent ?? '').toContain('veículo');

    const link = emptyFixture.nativeElement.querySelector(
      'a[href="/profile/vehicles"]',
    ) as HTMLAnchorElement | null;
    expect(link).not.toBeNull();
  });

  it('exibe o checkbox Modo Elas por Elas para usuária female e envia women_only true quando marcado (CA3)', async () => {
    currentUserSignal.set(makeUser('female'));
    fixture.detectChanges();

    const checkbox = fixture.nativeElement.querySelector(
      '[data-testid="women-only"]',
    ) as HTMLInputElement | null;
    expect(checkbox).not.toBeNull();

    setInputValue('origin', 'UTFPR Campus');
    setInputValue('destination', 'Terminal Central');
    setInputValue('departure-time', '2099-05-10T09:00');
    setInputValue('total-seats', '3');
    setInputValue('vehicle-id', 'veh-1');

    checkbox!.checked = true;
    checkbox!.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    const form = fixture.nativeElement.querySelector('[data-testid="ride-form"]') as HTMLFormElement;
    form.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    fixture.detectChanges();

    expect(createRideMock).toHaveBeenCalledWith(
      expect.objectContaining({
        women_only: true,
      }),
    );
  });

  it('não exibe o checkbox Modo Elas por Elas quando gênero é male ou other (CA3)', () => {
    for (const gender of ['male', 'other'] as const) {
      currentUserSignal.set(makeUser(gender));
      fixture.detectChanges();

      const checkbox = fixture.nativeElement.querySelector('[data-testid="women-only"]');
      expect(checkbox).toBeNull();
    }
  });

  it('mantém os valores do formulário, exibe mensagem de erro e reabilita o botão quando ocorre erro ao publicar (CA12)', async () => {
    createRideMock.mockRejectedValueOnce(
      new Error('Não foi possível publicar a carona. Tente novamente.'),
    );

    setInputValue('origin', 'UTFPR Campus');
    setInputValue('destination', 'Terminal Central');
    setInputValue('departure-time', '2099-05-10T09:00');
    setInputValue('total-seats', '3');
    setInputValue('vehicle-id', 'veh-1');
    fixture.detectChanges();

    const form = fixture.nativeElement.querySelector('[data-testid="ride-form"]') as HTMLFormElement;
    form.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    fixture.detectChanges();

    expect(router.navigateByUrl).not.toHaveBeenCalled();

    const errorAlert = fixture.nativeElement.querySelector(
      '[data-testid="submit-error"]',
    ) as HTMLElement | null;
    expect(errorAlert).not.toBeNull();
    expect(errorAlert?.getAttribute('role')).toBe('alert');
    expect(errorAlert?.textContent).toContain('Não foi possível publicar a carona');

    const submitButton = fixture.nativeElement.querySelector(
      '[data-testid="submit-ride"]',
    ) as HTMLButtonElement;
    expect(submitButton.disabled).toBe(false);

    expect(
      (fixture.nativeElement.querySelector('[data-testid="origin"]') as HTMLInputElement).value,
    ).toBe('UTFPR Campus');
    expect(
      (fixture.nativeElement.querySelector('[data-testid="destination"]') as HTMLInputElement)
        .value,
    ).toBe('Terminal Central');
    expect(
      (fixture.nativeElement.querySelector('[data-testid="departure-time"]') as HTMLInputElement)
        .value,
    ).toBe('2099-05-10T09:00');
    expect(
      (fixture.nativeElement.querySelector('[data-testid="total-seats"]') as HTMLInputElement)
        .value,
    ).toBe('3');
    expect(
      (fixture.nativeElement.querySelector('[data-testid="vehicle-id"]') as HTMLSelectElement)
        .value,
    ).toBe('veh-1');
  });

  it('evita envio duplo enquanto a requisição de publicação está pendente (CA12)', async () => {
    let resolveCreate!: (value: Ride) => void;
    createRideMock.mockImplementationOnce(
      () =>
        new Promise<Ride>((resolve) => {
          resolveCreate = resolve;
        }),
    );

    setInputValue('origin', 'UTFPR Campus');
    setInputValue('destination', 'Terminal Central');
    setInputValue('departure-time', '2099-05-10T09:00');
    setInputValue('total-seats', '3');
    setInputValue('vehicle-id', 'veh-1');
    fixture.detectChanges();

    const form = fixture.nativeElement.querySelector('[data-testid="ride-form"]') as HTMLFormElement;
    const submitButton = fixture.nativeElement.querySelector(
      '[data-testid="submit-ride"]',
    ) as HTMLButtonElement;

    form.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(submitButton.disabled).toBe(true);
    expect(createRideMock).toHaveBeenCalledTimes(1);

    submitButton.click();
    form.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(createRideMock).toHaveBeenCalledTimes(1);

    resolveCreate(createdRide);
    await fixture.whenStable();
    fixture.detectChanges();

    expect(router.navigateByUrl).toHaveBeenCalledWith('/rides');
  });

  it('desabilita o botão Publicar e exibe aviso visível em modo offline, impedindo submit via Enter, e reabilita ao voltar online (CA2, CA3)', async () => {
    setInputValue('origin', 'UTFPR Campus');
    setInputValue('destination', 'Terminal Central');
    setInputValue('departure-time', '2099-05-10T09:00');
    setInputValue('total-seats', '3');
    setInputValue('vehicle-id', 'veh-1');
    fixture.detectChanges();

    const submitButton = fixture.nativeElement.querySelector(
      '[data-testid="submit-ride"]',
    ) as HTMLButtonElement;
    expect(submitButton.disabled).toBe(false);

    Object.defineProperty(window.navigator, 'onLine', { configurable: true, value: false });
    window.dispatchEvent(new Event('offline'));
    fixture.detectChanges();

    expect(submitButton.disabled).toBe(true);
    const notice = fixture.nativeElement.querySelector(
      '[data-testid="offline-notice"]',
    ) as HTMLElement | null;
    expect(notice).not.toBeNull();
    expect(notice?.textContent).toContain('Ação indisponível sem conexão com a internet.');

    const form = fixture.nativeElement.querySelector('[data-testid="ride-form"]') as HTMLFormElement;
    form.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    expect(createRideMock).not.toHaveBeenCalled();

    Object.defineProperty(window.navigator, 'onLine', { configurable: true, value: true });
    window.dispatchEvent(new Event('online'));
    fixture.detectChanges();

    expect(submitButton.disabled).toBe(false);
    expect(fixture.nativeElement.querySelector('[data-testid="offline-notice"]')).toBeNull();
  });

  it('sai de loading, preserva os dados preenchidos e exibe erro de conexão quando a rede cai durante a publicação (CA5)', async () => {
    let rejectCreate!: (reason?: unknown) => void;
    createRideMock.mockImplementationOnce(
      () =>
        new Promise<Ride>((_resolve, reject) => {
          rejectCreate = reject;
        }),
    );

    setInputValue('origin', 'UTFPR Campus');
    setInputValue('destination', 'Terminal Central');
    setInputValue('departure-time', '2099-05-10T09:00');
    setInputValue('total-seats', '3');
    setInputValue('vehicle-id', 'veh-1');
    fixture.detectChanges();

    const form = fixture.nativeElement.querySelector('[data-testid="ride-form"]') as HTMLFormElement;
    const submitButton = fixture.nativeElement.querySelector(
      '[data-testid="submit-ride"]',
    ) as HTMLButtonElement;

    form.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    expect(submitButton.disabled).toBe(true);

    rejectCreate(new TypeError('Failed to fetch'));
    await fixture.whenStable();
    fixture.detectChanges();

    expect(submitButton.disabled).toBe(false);
    const errorAlert = fixture.nativeElement.querySelector(
      '[data-testid="submit-error"]',
    ) as HTMLElement | null;
    expect(errorAlert?.textContent).toContain(
      'Não foi possível concluir a operação por falta de conexão com a internet.',
    );
    expect(
      (fixture.nativeElement.querySelector('[data-testid="origin"]') as HTMLInputElement).value,
    ).toBe('UTFPR Campus');
    expect(
      (fixture.nativeElement.querySelector('[data-testid="destination"]') as HTMLInputElement)
        .value,
    ).toBe('Terminal Central');
    expect(
      (fixture.nativeElement.querySelector('[data-testid="departure-time"]') as HTMLInputElement)
        .value,
    ).toBe('2099-05-10T09:00');
    expect(
      (fixture.nativeElement.querySelector('[data-testid="total-seats"]') as HTMLInputElement)
        .value,
    ).toBe('3');
    expect(
      (fixture.nativeElement.querySelector('[data-testid="vehicle-id"]') as HTMLSelectElement)
        .value,
    ).toBe('veh-1');
  });
});

describe('RideFormComponent + errorInterceptor (CA13)', () => {
  it('aciona o interceptor 401 e não exibe sucesso nem cria carona quando a sessão expirou', async () => {
    const logoutMock = vi.fn().mockResolvedValue(undefined);
    const vehiclesSignal = signal<VehicleWithLock[]>([
      {
        id: 'veh-1',
        user_id: 'driver-1',
        brand_model: 'Fiat Uno',
        color: 'Branco',
        plate: 'ABC1D23',
        seats: 4,
        created_at: '2026-01-01T00:00:00.000Z',
        hasActiveRides: false,
      },
    ]);
    const currentUserSignal = signal<User | null>({
      id: 'driver-1',
      name: 'Motorista Teste',
      email: 'motorista@alunos.utfpr.edu.br',
      gender: 'female',
      created_at: '2026-01-01T00:00:00.000Z',
    });

    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [RideFormComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
        {
          provide: AuthService,
          useValue: {
            currentUser: currentUserSignal.asReadonly(),
            logout: logoutMock,
          },
        },
        {
          provide: VehicleService,
          useValue: {
            vehicles: vehiclesSignal.asReadonly(),
            getVehicles: vi.fn().mockResolvedValue(vehiclesSignal()),
          },
        },
        RideService,
      ],
    }).compileComponents();

    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const navigateByUrlSpy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    const httpTesting = TestBed.inject(HttpTestingController);

    const fixture = TestBed.createComponent(RideFormComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    setFieldValue(fixture, 'origin', 'UTFPR Campus');
    setFieldValue(fixture, 'destination', 'Terminal Central');
    setFieldValue(fixture, 'departure-time', '2099-05-10T09:00');
    setFieldValue(fixture, 'total-seats', '3');
    setFieldValue(fixture, 'vehicle-id', 'veh-1');
    fixture.detectChanges();

    const form = fixture.nativeElement.querySelector('[data-testid="ride-form"]') as HTMLFormElement;
    form.dispatchEvent(new Event('submit'));

    const req = httpTesting.expectOne(`${environment.supabaseUrl}/rest/v1/rides`);
    expect(req.request.method).toBe('POST');
    req.flush({ message: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' });

    await fixture.whenStable();
    fixture.detectChanges();

    expect(logoutMock).toHaveBeenCalledTimes(1);
    expect(navigateSpy).toHaveBeenCalledWith(['/login']);
    expect(navigateByUrlSpy).not.toHaveBeenCalledWith('/rides');
    expect(fixture.nativeElement.querySelector('[data-testid="submit-error"]')).toBeNull();
    httpTesting.verify();
  });
});
