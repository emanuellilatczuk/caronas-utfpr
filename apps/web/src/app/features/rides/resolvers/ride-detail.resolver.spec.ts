import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  convertToParamMap,
  provideRouter,
  RedirectCommand,
  Router,
  RouterStateSnapshot,
} from '@angular/router';
import { Ride } from '../../../core/models/ride.model';
import { User } from '../../../core/models/user.model';
import { AuthService } from '../../../core/services/auth.service';
import { NetworkStatusService } from '../../../core/services/network-status.service';
import { RideService, SessionExpiredError } from '../../../core/services/ride.service';
import { resolveRideDetail, rideDetailResolver } from './ride-detail.resolver';

describe('rideDetailResolver', () => {
  let router: Router;
  let getRideByIdSpy: ReturnType<typeof vi.fn<(id: string) => Promise<Ride | null>>>;
  let currentUserSignal: ReturnType<typeof signal<User | null>>;
  let isOfflineSignal: ReturnType<typeof signal<boolean>>;

  const createUser = (gender: User['gender']): User => ({
    id: 'user-1',
    name: 'Pessoa Usuária',
    email: 'usuario@utfpr.edu.br',
    gender,
    created_at: '2026-01-01T00:00:00Z',
  });

  const createRide = (overrides: Partial<Ride> = {}): Ride => ({
    id: 'ride-123',
    driver_id: 'driver-1',
    vehicle_id: 'vehicle-1',
    origin: 'UTFPR Campus Curitiba',
    destination: 'Terminal Guadalupe',
    departure_time: '2026-12-10T18:00:00Z',
    total_seats: 3,
    available_seats: 2,
    meeting_point: 'Portaria Central',
    women_only: false,
    status: 'open',
    created_at: '2026-12-01T10:00:00Z',
    driver: {
      id: 'driver-1',
      name: 'Ana Silva',
      gender: 'female',
      average_rating: 4.9,
    },
    vehicle: {
      id: 'vehicle-1',
      brand_model: 'Fiat Argo',
      color: 'Prata',
    },
    ...overrides,
  });

  const createRoute = (id: string | null): ActivatedRouteSnapshot =>
    ({
      paramMap: convertToParamMap(id !== null ? { id } : {}),
    }) as ActivatedRouteSnapshot;

  const createState = (url: string): RouterStateSnapshot => ({ url }) as RouterStateSnapshot;

  beforeEach(() => {
    getRideByIdSpy = vi.fn<(id: string) => Promise<Ride | null>>();
    currentUserSignal = signal<User | null>(createUser('male'));
    isOfflineSignal = signal(false);

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: RideService,
          useValue: {
            getRideById: getRideByIdSpy,
          },
        },
        {
          provide: AuthService,
          useValue: {
            currentUser: currentUserSignal.asReadonly(),
          },
        },
        {
          provide: NetworkStatusService,
          useValue: {
            isOffline: isOfflineSignal.asReadonly(),
          },
        },
      ],
    });

    router = TestBed.inject(Router);
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('deve retornar { status: "loaded", ride } quando a carona existe e é compatível com o perfil (CA1)', async () => {
    const ride = createRide({ women_only: false });
    getRideByIdSpy.mockResolvedValue(ride);

    const result = await TestBed.runInInjectionContext(() =>
      rideDetailResolver(createRoute('ride-123'), createState('/rides/ride-123')),
    );

    expect(getRideByIdSpy).toHaveBeenCalledWith('ride-123');
    expect(result).toEqual({ status: 'loaded', ride });
  });

  it('deve permitir carona women_only quando usuária possui gênero feminino (CA1, RN08)', async () => {
    currentUserSignal.set(createUser('female'));
    const ride = createRide({ women_only: true });
    getRideByIdSpy.mockResolvedValue(ride);

    const result = await TestBed.runInInjectionContext(() =>
      rideDetailResolver(createRoute('ride-123'), createState('/rides/ride-123')),
    );

    expect(result).toEqual({ status: 'loaded', ride });
  });

  it('deve redirecionar para /not-found quando carona women_only é acessada por usuário sem gênero feminino (CA2, RN08)', async () => {
    currentUserSignal.set(createUser('male'));
    const ride = createRide({ women_only: true });
    getRideByIdSpy.mockResolvedValue(ride);

    const result = await TestBed.runInInjectionContext(() =>
      rideDetailResolver(createRoute('ride-123'), createState('/rides/ride-123')),
    );

    expect(result).toBeInstanceOf(RedirectCommand);
    expect(router.serializeUrl((result as RedirectCommand).redirectTo)).toBe('/not-found');
  });

  it('deve redirecionar para /not-found quando carona women_only é acessada com gênero other (CA2, RN08)', async () => {
    currentUserSignal.set(createUser('other'));
    const ride = createRide({ women_only: true });
    getRideByIdSpy.mockResolvedValue(ride);

    const result = await TestBed.runInInjectionContext(() =>
      rideDetailResolver(createRoute('ride-123'), createState('/rides/ride-123')),
    );

    expect(result).toBeInstanceOf(RedirectCommand);
    expect(router.serializeUrl((result as RedirectCommand).redirectTo)).toBe('/not-found');
  });

  it('deve redirecionar para /not-found quando a carona não existe (null) (CA3)', async () => {
    getRideByIdSpy.mockResolvedValue(null);

    const result = await TestBed.runInInjectionContext(() =>
      rideDetailResolver(createRoute('999999'), createState('/rides/999999')),
    );

    expect(getRideByIdSpy).toHaveBeenCalledWith('999999');
    expect(result).toBeInstanceOf(RedirectCommand);
    expect(router.serializeUrl((result as RedirectCommand).redirectTo)).toBe('/not-found');
  });

  it('deve redirecionar para /not-found quando o parâmetro id está ausente (CA3)', async () => {
    const result = await TestBed.runInInjectionContext(() =>
      rideDetailResolver(createRoute(null), createState('/rides')),
    );

    expect(getRideByIdSpy).not.toHaveBeenCalled();
    expect(result).toBeInstanceOf(RedirectCommand);
    expect(router.serializeUrl((result as RedirectCommand).redirectTo)).toBe('/not-found');
  });

  it('deve redirecionar para /login quando ocorre SessionExpiredError (CA7)', async () => {
    getRideByIdSpy.mockRejectedValue(new SessionExpiredError());

    const result = await TestBed.runInInjectionContext(() =>
      rideDetailResolver(createRoute('ride-123'), createState('/rides/ride-123')),
    );

    expect(result).toBeInstanceOf(RedirectCommand);
    expect(router.serializeUrl((result as RedirectCommand).redirectTo)).toBe('/login');
  });

  it('deve retornar { status: "error", rideId } em falha de rede ou erro 500 (CA6)', async () => {
    getRideByIdSpy.mockRejectedValue(new Error('Falha de rede'));

    const result = await TestBed.runInInjectionContext(() =>
      rideDetailResolver(createRoute('ride-123'), createState('/rides/ride-123')),
    );

    expect(result).toEqual({ status: 'error', rideId: 'ride-123' });
  });

  it('deve retornar { status: "loaded", ride } offline quando a carona está em cache (CA4)', async () => {
    isOfflineSignal.set(true);
    const ride = createRide();
    getRideByIdSpy.mockResolvedValue(ride);

    const result = await TestBed.runInInjectionContext(() =>
      rideDetailResolver(createRoute('ride-123'), createState('/rides/ride-123')),
    );

    expect(result).toEqual({ status: 'loaded', ride });
  });

  it('deve retornar { status: "error", rideId } offline quando a carona não está em cache, sem redirecionar para /not-found (CA4)', async () => {
    isOfflineSignal.set(true);
    getRideByIdSpy.mockResolvedValue(null);

    const result = await TestBed.runInInjectionContext(() =>
      rideDetailResolver(createRoute('ride-123'), createState('/rides/ride-123')),
    );

    expect(result).toEqual({ status: 'error', rideId: 'ride-123' });
  });

  describe('resolveRideDetail', () => {
    it('deve retornar { status: "redirect", redirectTo: "/not-found" } quando id for nulo', async () => {
      const result = await resolveRideDetail(null, { getRideById: getRideByIdSpy }, 'male');

      expect(getRideByIdSpy).not.toHaveBeenCalled();
      expect(result).toEqual({ status: 'redirect', redirectTo: '/not-found' });
    });

    it('deve retornar { status: "redirect", redirectTo: "/not-found" } para carona women_only sem gênero feminino (RN08)', async () => {
      getRideByIdSpy.mockResolvedValue(createRide({ women_only: true }));

      const result = await resolveRideDetail('ride-123', { getRideById: getRideByIdSpy }, 'male');

      expect(result).toEqual({ status: 'redirect', redirectTo: '/not-found' });
    });

    it('deve retornar { status: "redirect", redirectTo: "/login" } em SessionExpiredError', async () => {
      getRideByIdSpy.mockRejectedValue(new SessionExpiredError());

      const result = await resolveRideDetail('ride-123', { getRideById: getRideByIdSpy }, 'male');

      expect(result).toEqual({ status: 'redirect', redirectTo: '/login' });
    });

    it('deve retornar { status: "loaded", ride } quando elegível', async () => {
      const ride = createRide({ women_only: true });
      getRideByIdSpy.mockResolvedValue(ride);

      const result = await resolveRideDetail('ride-123', { getRideById: getRideByIdSpy }, 'female');

      expect(result).toEqual({ status: 'loaded', ride });
    });

    it('deve retornar { status: "error", rideId } quando offline e carona não está em cache', async () => {
      getRideByIdSpy.mockResolvedValue(null);

      const result = await resolveRideDetail(
        'ride-123',
        { getRideById: getRideByIdSpy },
        'male',
        true,
      );

      expect(result).toEqual({ status: 'error', rideId: 'ride-123' });
    });
  });
});
