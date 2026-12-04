import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { Gender, User } from '../models/user.model';
import { Ride, RideReview, RideSearchCriteria, RideVehicle } from '../models/ride.model';
import { VehicleWithLock } from '../models/vehicle.model';
import { AuthService } from './auth.service';
import { NetworkStatusService } from './network-status.service';
import { OfflineCacheService } from './offline-cache.service';
import { CreateRideInput, RideService, SessionExpiredError } from './ride.service';
import { VehicleService } from './vehicle.service';

describe('RideService', () => {
  let service: RideService;
  let httpTesting: HttpTestingController;
  let offlineCache: OfflineCacheService;
  let currentUserSignal: ReturnType<typeof signal<User | null>>;
  let vehiclesSignal: ReturnType<typeof signal<VehicleWithLock[]>>;
  let isOfflineSignal: ReturnType<typeof signal<boolean>>;

  const restUrl = `${environment.supabaseUrl}/rest/v1`;

  const driver = (id: string, gender: Gender, name = `Driver ${id}`) => ({
    id,
    name,
    email: `${id}@alunos.utfpr.edu.br`,
    gender,
    created_at: '2026-01-01T00:00:00.000Z',
  });

  const ride = (id: string, overrides: Partial<Ride> = {}): Ride => ({
    id,
    driver_id: 'driver-female',
    vehicle_id: 'vehicle-1',
    origin: 'São João',
    destination: 'Centro',
    departure_time: localTimestamp('2099-05-10', '09:00'),
    total_seats: 4,
    available_seats: 2,
    meeting_point: 'Campus',
    women_only: false,
    status: 'open',
    created_at: '2099-01-01T00:00:00.000Z',
    ...overrides,
  });

  beforeEach(() => {
    localStorage.clear();
    currentUserSignal = signal<User | null>(driver('driver-female', 'female'));
    isOfflineSignal = signal<boolean>(false);
    vehiclesSignal = signal<VehicleWithLock[]>([
      {
        id: 'vehicle-1',
        user_id: 'driver-female',
        brand_model: 'Toyota Corolla',
        color: 'Prata',
        plate: 'ABC1D23',
        seats: 4,
        created_at: '2026-01-01T00:00:00.000Z',
        hasActiveRides: false,
      },
    ]);

    TestBed.configureTestingModule({
      providers: [
        RideService,
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: AuthService,
          useValue: {
            currentUser: () => currentUserSignal(),
          },
        },
        {
          provide: VehicleService,
          useValue: {
            vehicles: vehiclesSignal.asReadonly(),
            getVehicles: async () => vehiclesSignal(),
          },
        },
        {
          provide: NetworkStatusService,
          useValue: {
            isOffline: isOfflineSignal.asReadonly(),
            isOnline: () => !isOfflineSignal(),
          },
        },
      ],
    });

    service = TestBed.inject(RideService);
    httpTesting = TestBed.inject(HttpTestingController);
    offlineCache = TestBed.inject(OfflineCacheService);
  });

  afterEach(() => {
    httpTesting.verify();
    localStorage.clear();
  });

  describe('createRide', () => {
    const input: CreateRideInput = {
      vehicle_id: 'vehicle-1',
      origin: '  UTFPR Centro ',
      destination: 'Jardim das Flores',
      meeting_point: 'Entrada principal',
      departure_time: '2099-05-10T09:00',
      total_seats: 3,
      women_only: false,
    };

    it('deve criar carona aberta com vagas restantes iguais às totais e motorista da sessão', async () => {
      const promise = service.createRide(input);

      const req = httpTesting.expectOne(`${restUrl}/rides`);
      expect(req.request.method).toBe('POST');
      const body = req.request.body;
      expect(body).toMatchObject({
        driver_id: 'driver-female',
        vehicle_id: 'vehicle-1',
        origin: 'UTFPR Centro',
        destination: 'Jardim das Flores',
        meeting_point: 'Entrada principal',
        total_seats: 3,
        available_seats: 3,
        women_only: false,
        status: 'open',
      });
      expect(body.departure_time).toBe(new Date('2099-05-10T09:00').toISOString());
      expect(typeof body.created_at).toBe('string');

      expect(req.request.headers.get('Prefer')).toBe('return=representation');
      req.flush([{ ...body, id: 'ride-new' }]);
      await expect(promise).resolves.toMatchObject({ id: 'ride-new', status: 'open' });
    });

    it('não deve enviar nenhum atributo de preço, tarifa ou pagamento (RN21)', async () => {
      const promise = service.createRide(input);
      const req = httpTesting.expectOne(`${restUrl}/rides`);
      const keys = Object.keys(req.request.body).join(' ');
      expect(keys).not.toMatch(/price|fare|payment|valor|tarifa|pagamento/i);
      req.flush({ ...req.request.body, id: 'ride-new' });
      await promise;
    });
  });

  async function search(
    criteria: RideSearchCriteria,
    rides: Ride[],
    users = [driver('driver-female', 'female')],
    vehicles: RideVehicle[] = [{ id: 'vehicle-1', brand_model: 'Toyota Corolla', color: 'Prata' }],
    reviews: RideReview[] = [
      {
        id: 'review-1',
        ride_id: 'ride-reviewed-1',
        reviewer_id: 'passenger-1',
        reviewed_id: 'driver-female',
        rating: 4,
        created_at: '2099-01-01T00:00:00.000Z',
      },
      {
        id: 'review-2',
        ride_id: 'ride-reviewed-2',
        reviewer_id: 'passenger-2',
        reviewed_id: 'driver-female',
        rating: 5,
        created_at: '2099-01-02T00:00:00.000Z',
      },
    ],
  ): Promise<Ride[]> {
    const result = service.searchRides(criteria);
    httpTesting.expectOne(`${restUrl}/rides?select=*`).flush(rides);
    httpTesting.expectOne(`${restUrl}/users?select=*`).flush(users);
    httpTesting.expectOne(`${restUrl}/vehicles?select=*`).flush(vehicles);
    httpTesting.expectOne(`${restUrl}/reviews?select=*`).flush(reviews);
    return result;
  }

  const criteria = (overrides: Partial<RideSearchCriteria> = {}): RideSearchCriteria => ({
    origin: 'sao joao',
    destination: 'centro',
    date: '2099-05-10',
    time: '09:00',
    passengerGender: 'female',
    womenOnly: false,
    ...overrides,
  });

  function localTimestamp(date: string, time: string): string {
    const [year, month, day] = date.split('-').map(Number);
    const [hours, minutes] = time.split(':').map(Number);
    return new Date(year, month - 1, day, hours, minutes).toISOString();
  }

  it('normaliza maiúsculas, acentos, espaços e usa correspondência parcial em origem e destino', async () => {
    const results = await search(
      criteria({
        origin: '  SAO   JOAO ',
        destination: '  das flores ',
      }),
      [
        ride('matching', {
          origin: '  São   João - UTFPR ',
          destination: 'Jardim das Flores',
        }),
        ride('wrong-origin', { origin: 'Curitiba' }),
        ride('wrong-destination', { destination: 'Terminal' }),
      ],
    );

    expect(results.map(({ id }) => id)).toEqual(['matching']);
  });

  it('aceita somente a data exata e partidas no horário informado ou depois', async () => {
    const results = await search(criteria({ date: '2099-05-10', time: '10:00' }), [
      ride('same-time', { departure_time: localTimestamp('2099-05-10', '10:00') }),
      ride('later', { departure_time: localTimestamp('2099-05-10', '10:30') }),
      ride('earlier', { departure_time: localTimestamp('2099-05-10', '09:59') }),
      ride('other-date', { departure_time: localTimestamp('2099-05-11', '11:00') }),
    ]);

    expect(results.map(({ id }) => id)).toEqual(['same-time', 'later']);
  });

  it('exclui partidas já passadas no momento da busca, status diferente de open e vagas esgotadas', async () => {
    const results = await search(
      criteria({
        date: '2020-05-10',
        time: '08:00',
      }),
      [
        ride('past', { departure_time: localTimestamp('2020-05-10', '09:00') }),
        ride('cancelled', {
          departure_time: localTimestamp('2099-05-10', '09:00'),
          status: 'cancelled',
        }),
        ride('full', {
          departure_time: localTimestamp('2099-05-10', '09:00'),
          available_seats: 0,
        }),
      ],
    );

    expect(results).toEqual([]);
  });

  it('omite caronas women-only para passageiros masculinos e other', async () => {
    const womenOnlyRide = ride('women-only', { women_only: true });

    for (const passengerGender of ['male', 'other'] as const) {
      const results = await search(criteria({ passengerGender }), [womenOnlyRide]);
      expect(results).toEqual([]);
    }
  });

  it('com o filtro women-only ativo aceita apenas carona exclusiva com motorista mulher', async () => {
    const results = await search(
      criteria({ womenOnly: true }),
      [
        ride('eligible', { women_only: true }),
        ride('not-exclusive', { women_only: false }),
        ride('male-driver', {
          id: 'male-driver-ride',
          driver_id: 'driver-male',
          women_only: true,
        }),
      ],
      [driver('driver-female', 'female'), driver('driver-male', 'male')],
    );

    expect(results.map(({ id }) => id)).toEqual(['eligible']);
  });

  it('inclui veículo e avaliação média do motorista nos resultados', async () => {
    const results = await search(criteria(), [ride('with-details')]);

    expect(results[0]).toMatchObject({
      driver: { average_rating: 4.5 },
      vehicle: { brand_model: 'Toyota Corolla', color: 'Prata' },
    });
  });

  it('hidrata motorista com nome, foto e média de avaliações derivada de reviews e veículo em getRides', async () => {
    const resultPromise = service.getRides();
    httpTesting.expectOne(`${restUrl}/rides?select=*`).flush([
      ride('rated-ride', { driver_id: 'driver-female', vehicle_id: 'vehicle-1' }),
      ride('unrated-ride', { driver_id: 'driver-male', vehicle_id: 'vehicle-2' }),
    ]);
    httpTesting.expectOne(`${restUrl}/users?select=*`).flush([
      {
        ...driver('driver-female', 'female', 'Ana Souza'),
        avatar_url: 'https://example.com/ana.jpg',
      },
      driver('driver-male', 'male', 'João Lima'),
    ]);
    httpTesting.expectOne(`${restUrl}/vehicles?select=*`).flush([
      { id: 'vehicle-1', brand_model: 'Toyota Corolla', color: 'Prata' },
      { id: 'vehicle-2', brand_model: 'Honda Civic', color: 'Preto' },
    ]);
    httpTesting.expectOne(`${restUrl}/reviews?select=*`).flush([
      {
        id: 'review-1',
        ride_id: 'ride-reviewed-1',
        reviewer_id: 'passenger-1',
        reviewed_id: 'driver-female',
        rating: 4,
        created_at: '2099-01-01T00:00:00.000Z',
      },
      {
        id: 'review-2',
        ride_id: 'ride-reviewed-2',
        reviewer_id: 'passenger-2',
        reviewed_id: 'driver-female',
        rating: 5,
        created_at: '2099-01-02T00:00:00.000Z',
      },
    ]);

    const results = await resultPromise;
    expect(results[0]).toMatchObject({
      id: 'rated-ride',
      driver: {
        id: 'driver-female',
        name: 'Ana Souza',
        gender: 'female',
        avatar_url: 'https://example.com/ana.jpg',
        average_rating: 4.5,
      },
      vehicle: { id: 'vehicle-1', brand_model: 'Toyota Corolla', color: 'Prata' },
    });
    expect(results[1]).toMatchObject({
      id: 'unrated-ride',
      driver: {
        id: 'driver-male',
        name: 'João Lima',
        gender: 'male',
      },
      vehicle: { id: 'vehicle-2', brand_model: 'Honda Civic', color: 'Preto' },
    });
    expect(results[1]?.driver?.average_rating).toBeUndefined();
  });

  describe('createRide', () => {
    it('faz POST em /rides com status open, available_seats igual a total_seats, driver_id da sessão, textos com trim e sem campo de preço (CA1, CA2)', async () => {
      const departureTime = localTimestamp('2099-05-10', '09:00');
      const createPromise = service.createRide({
        origin: '  UTFPR Campus  ',
        destination: '  Terminal Central  ',
        meeting_point: '  Portaria Principal  ',
        departure_time: departureTime,
        total_seats: 3,
        vehicle_id: 'vehicle-1',
      });

      const req = httpTesting.expectOne(`${restUrl}/rides`);
      expect(req.request.method).toBe('POST');

      const body = req.request.body as Record<string, unknown>;
      expect(body).toMatchObject({
        driver_id: 'driver-female',
        vehicle_id: 'vehicle-1',
        origin: 'UTFPR Campus',
        destination: 'Terminal Central',
        meeting_point: 'Portaria Principal',
        departure_time: new Date(departureTime).toISOString(),
        total_seats: 3,
        available_seats: 3,
        women_only: false,
        status: 'open',
      });
      expect(typeof body['created_at']).toBe('string');

      for (const forbiddenField of ['price', 'fare', 'amount', 'value', 'cost', 'payment_method']) {
        expect(body).not.toHaveProperty(forbiddenField);
      }

      const createdRide: Ride = {
        id: 'ride-new-1',
        driver_id: 'driver-female',
        vehicle_id: 'vehicle-1',
        origin: 'UTFPR Campus',
        destination: 'Terminal Central',
        meeting_point: 'Portaria Principal',
        departure_time: new Date(departureTime).toISOString(),
        total_seats: 3,
        available_seats: 3,
        women_only: false,
        status: 'open',
        created_at: String(body['created_at']),
      };
      expect(req.request.headers.get('Prefer')).toBe('return=representation');
      req.flush([createdRide]);

      const result = await createPromise;
      expect(result).toEqual(createdRide);
    });

    it('rejeita data e horário passados ou iguais ao momento atual sem fazer POST (CA8)', async () => {
      await expect(
        service.createRide({
          origin: 'UTFPR Campus',
          destination: 'Terminal Central',
          meeting_point: 'Portaria Principal',
          departure_time: localTimestamp('2020-05-10', '09:00'),
          total_seats: 2,
          vehicle_id: 'vehicle-1',
        }),
      ).rejects.toThrow('A data e o horário da carona devem ser futuros');

      httpTesting.expectNone(`${restUrl}/rides`);
    });

    it('rejeita vagas fora da faixa de 1 a 6 sem fazer POST (CA9)', async () => {
      const futureTime = localTimestamp('2099-05-10', '09:00');

      for (const invalidSeats of [0, 7, 1.5]) {
        await expect(
          service.createRide({
            origin: 'UTFPR Campus',
            destination: 'Terminal Central',
            meeting_point: 'Portaria Principal',
            departure_time: futureTime,
            total_seats: invalidSeats,
            vehicle_id: 'vehicle-1',
          }),
        ).rejects.toThrow('O número de vagas deve ser de no mínimo 1 e no máximo 6');
      }

      httpTesting.expectNone(`${restUrl}/rides`);
    });

    it('rejeita vagas maiores que os assentos do veículo selecionado sem fazer POST (CA9)', async () => {
      vehiclesSignal.set([
        {
          id: 'vehicle-2-seats',
          user_id: 'driver-female',
          brand_model: 'Smart Fortwo',
          color: 'Preto',
          plate: 'XYZ1A23',
          seats: 2,
          created_at: '2026-01-01T00:00:00.000Z',
          hasActiveRides: false,
        },
      ]);

      await expect(
        service.createRide({
          origin: 'UTFPR Campus',
          destination: 'Terminal Central',
          meeting_point: 'Portaria Principal',
          departure_time: localTimestamp('2099-05-10', '09:00'),
          total_seats: 3,
          vehicle_id: 'vehicle-2-seats',
        }),
      ).rejects.toThrow('O número de vagas não pode exceder os assentos do veículo selecionado');

      httpTesting.expectNone(`${restUrl}/rides`);
    });

    it('rejeita ausência de veículo ou veículo inexistente sem fazer POST (CA10)', async () => {
      const futureTime = localTimestamp('2099-05-10', '09:00');

      for (const invalidVehicleId of ['', '   ', 'non-existent']) {
        await expect(
          service.createRide({
            origin: 'UTFPR Campus',
            destination: 'Terminal Central',
            meeting_point: 'Portaria Principal',
            departure_time: futureTime,
            total_seats: 2,
            vehicle_id: invalidVehicleId,
          }),
        ).rejects.toThrow('Selecione um veículo cadastrado');
      }

      httpTesting.expectNone(`${restUrl}/rides`);
    });

    it('permite criar carona com women_only true quando a motorista tem gênero female (CA3)', async () => {
      currentUserSignal.set(driver('driver-female', 'female'));
      const departureTime = localTimestamp('2099-05-10', '09:00');

      const createPromise = service.createRide({
        origin: 'UTFPR Campus',
        destination: 'Terminal Central',
        meeting_point: 'Portaria Principal',
        departure_time: departureTime,
        total_seats: 3,
        vehicle_id: 'vehicle-1',
        women_only: true,
      });

      const req = httpTesting.expectOne(`${restUrl}/rides`);
      expect(req.request.method).toBe('POST');
      expect((req.request.body as Record<string, unknown>)['women_only']).toBe(true);

      const createdRide = ride('ride-women-only', { women_only: true });
      expect(req.request.headers.get('Prefer')).toBe('return=representation');
      req.flush([createdRide]);

      const result = await createPromise;
      expect(result.women_only).toBe(true);
    });

    it('rejeita criação com women_only true sem fazer POST quando gênero é male ou other (CA3)', async () => {
      const futureTime = localTimestamp('2099-05-10', '09:00');

      for (const nonFemaleGender of ['male', 'other'] as const) {
        currentUserSignal.set(driver(`driver-${nonFemaleGender}`, nonFemaleGender));

        await expect(
          service.createRide({
            origin: 'UTFPR Campus',
            destination: 'Terminal Central',
            meeting_point: 'Portaria Principal',
            departure_time: futureTime,
            total_seats: 2,
            vehicle_id: 'vehicle-1',
            women_only: true,
          }),
        ).rejects.toThrow();
      }

      httpTesting.expectNone(`${restUrl}/rides`);
    });

    it('traduz erro HTTP 401 para SessionExpiredError (CA13)', async () => {
      const createPromise = service.createRide({
        origin: 'UTFPR Campus',
        destination: 'Terminal Central',
        meeting_point: 'Portaria Principal',
        departure_time: localTimestamp('2099-05-10', '09:00'),
        total_seats: 2,
        vehicle_id: 'vehicle-1',
      });

      const req = httpTesting.expectOne(`${restUrl}/rides`);
      req.flush({ message: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' });

      await expect(createPromise).rejects.toThrow(SessionExpiredError);
    });

    it('traduz erro HTTP 500 ou falha de rede para mensagem amigável de publicação (CA12)', async () => {
      const createPromise = service.createRide({
        origin: 'UTFPR Campus',
        destination: 'Terminal Central',
        meeting_point: 'Portaria Principal',
        departure_time: localTimestamp('2099-05-10', '09:00'),
        total_seats: 2,
        vehicle_id: 'vehicle-1',
      });

      const req = httpTesting.expectOne(`${restUrl}/rides`);
      req.flush({ message: 'Server Error' }, { status: 500, statusText: 'Internal Server Error' });

      await expect(createPromise).rejects.toThrow(
        'Não foi possível publicar a carona. Tente novamente.',
      );
    });
  });

  describe('loadMyRides', () => {
    it('carrega apenas caronas do driver_id logado e agrupa em openRides, completedRides e cancelledRides', async () => {
      currentUserSignal.set(driver('driver-female', 'female'));

      const rides: Ride[] = [
        ride('open-future', {
          driver_id: 'driver-female',
          status: 'open',
          departure_time: localTimestamp('2099-05-10', '09:00'),
        }),
        ride('open-past', {
          driver_id: 'driver-female',
          status: 'open',
          departure_time: localTimestamp('2020-01-10', '09:00'),
        }),
        ride('completed-1', {
          driver_id: 'driver-female',
          status: 'completed',
          departure_time: localTimestamp('2025-03-10', '09:00'),
        }),
        ride('cancelled-1', {
          driver_id: 'driver-female',
          status: 'cancelled',
          departure_time: localTimestamp('2025-04-10', '09:00'),
        }),
        ride('other-driver-ride', {
          driver_id: 'driver-male',
          status: 'open',
        }),
      ];

      const loadPromise = service.loadMyRides();
      httpTesting.expectOne(`${restUrl}/rides?select=*`).flush(rides);
      httpTesting
        .expectOne(`${restUrl}/users?select=*`)
        .flush([driver('driver-female', 'female'), driver('driver-male', 'male')]);
      httpTesting
        .expectOne(`${restUrl}/vehicles?select=*`)
        .flush([{ id: 'vehicle-1', brand_model: 'Toyota Corolla', color: 'Prata' }]);
      httpTesting.expectOne(`${restUrl}/reviews?select=*`).flush([]);

      const result = await loadPromise;

      expect(result.map((r) => r.id)).toEqual([
        'open-future',
        'open-past',
        'completed-1',
        'cancelled-1',
      ]);
      expect(service.myRides().map((r) => r.id)).toEqual([
        'open-future',
        'open-past',
        'completed-1',
        'cancelled-1',
      ]);
      expect(service.openRides().map((r) => r.id)).toEqual(['open-future', 'open-past']);
      expect(service.completedRides().map((r) => r.id)).toEqual(['completed-1']);
      expect(service.cancelledRides().map((r) => r.id)).toEqual(['cancelled-1']);
    });

    it('retorna lista vazia quando não há usuário autenticado', async () => {
      currentUserSignal.set(null);

      const result = await service.loadMyRides();

      expect(result).toEqual([]);
      expect(service.myRides()).toEqual([]);
      httpTesting.expectNone(`${restUrl}/rides`);
    });
  });

  describe('history', () => {
    it('filtra apenas caronas completed e cancelled do motorista logado, ordenadas da mais recente para a mais antiga (CA5)', async () => {
      currentUserSignal.set(driver('driver-female', 'female'));

      const rides: Ride[] = [
        ride('open-1', {
          driver_id: 'driver-female',
          status: 'open',
          departure_time: localTimestamp('2099-05-10', '09:00'),
        }),
        ride('in-progress-1', {
          driver_id: 'driver-female',
          status: 'in_progress',
          departure_time: localTimestamp('2025-05-01', '10:00'),
        }),
        ride('completed-old', {
          driver_id: 'driver-female',
          status: 'completed',
          departure_time: localTimestamp('2025-01-10', '08:00'),
        }),
        ride('cancelled-newest', {
          driver_id: 'driver-female',
          status: 'cancelled',
          departure_time: localTimestamp('2025-04-20', '18:00'),
        }),
        ride('completed-middle', {
          driver_id: 'driver-female',
          status: 'completed',
          departure_time: localTimestamp('2025-03-15', '12:00'),
        }),
        ride('other-driver-completed', {
          driver_id: 'driver-male',
          status: 'completed',
          departure_time: localTimestamp('2025-06-01', '12:00'),
        }),
      ];

      const loadPromise = service.loadMyRides();
      httpTesting.expectOne(`${restUrl}/rides?select=*`).flush(rides);
      httpTesting
        .expectOne(`${restUrl}/users?select=*`)
        .flush([driver('driver-female', 'female'), driver('driver-male', 'male')]);
      httpTesting
        .expectOne(`${restUrl}/vehicles?select=*`)
        .flush([{ id: 'vehicle-1', brand_model: 'Toyota Corolla', color: 'Prata' }]);
      httpTesting.expectOne(`${restUrl}/reviews?select=*`).flush([]);

      await loadPromise;

      expect(service.history().map((r) => r.id)).toEqual([
        'cancelled-newest',
        'completed-middle',
        'completed-old',
      ]);
    });
  });

  describe('cancelRide', () => {
    it('faz PATCH com status cancelled, remove a carona de openRides e a move para cancelledRides (CA6)', async () => {
      currentUserSignal.set(driver('driver-female', 'female'));
      const openRide = ride('ride-to-cancel', {
        driver_id: 'driver-female',
        status: 'open',
      });

      const loadPromise = service.loadMyRides();
      httpTesting.expectOne(`${restUrl}/rides?select=*`).flush([openRide]);
      httpTesting
        .expectOne(`${restUrl}/users?select=*`)
        .flush([driver('driver-female', 'female')]);
      httpTesting
        .expectOne(`${restUrl}/vehicles?select=*`)
        .flush([{ id: 'vehicle-1', brand_model: 'Toyota Corolla', color: 'Prata' }]);
      httpTesting.expectOne(`${restUrl}/reviews?select=*`).flush([]);
      await loadPromise;

      expect(service.openRides().map((r) => r.id)).toEqual(['ride-to-cancel']);
      expect(service.cancelledRides()).toEqual([]);

      const cancelPromise = service.cancelRide('ride-to-cancel');

      const requestsReq = httpTesting.expectOne(
        `${restUrl}/ride_requests?ride_id=eq.ride-to-cancel&status=eq.accepted&select=*`,
      );
      expect(requestsReq.request.method).toBe('GET');
      requestsReq.flush([]);

      await new Promise((resolve) => setTimeout(resolve, 0));

      const req = httpTesting.expectOne(`${restUrl}/rides?id=eq.ride-to-cancel`);
      expect(req.request.method).toBe('PATCH');
      expect(req.request.body).toEqual({ status: 'cancelled' });

      const updatedRide: Ride = { ...openRide, status: 'cancelled' };
      expect(req.request.headers.get('Prefer')).toBe('return=representation');
      req.flush([updatedRide]);

      const result = await cancelPromise;
      expect(result.status).toBe('cancelled');
      expect(service.openRides()).toEqual([]);
      expect(service.cancelledRides().map((r) => r.id)).toEqual(['ride-to-cancel']);

      // Prova que a busca da US04 não retorna a carona cancelada
      const searchResults = await search(criteria(), [updatedRide]);
      expect(searchResults).toEqual([]);
    });

    it('conta apenas ride_requests accepted da carona filtrando na query em countAffectedPassengers (CA7)', async () => {
      // TODO #4: ride_requests accepted existem apenas como seed/teste até a US05 (#4).
      const countPromise = service.countAffectedPassengers('ride-with-passengers');

      const req = httpTesting.expectOne(
        `${restUrl}/ride_requests?ride_id=eq.ride-with-passengers&status=eq.accepted&select=*`,
      );
      expect(req.request.method).toBe('GET');
      expect(req.request.params.get('ride_id')).toBe('eq.ride-with-passengers');
      expect(req.request.params.get('status')).toBe('eq.accepted');
      req.flush([
        {
          id: 'req-1',
          ride_id: 'ride-with-passengers',
          passenger_id: 'passenger-1',
          status: 'accepted',
          created_at: '2026-01-01T00:00:00.000Z',
        },
        {
          id: 'req-2',
          ride_id: 'ride-with-passengers',
          passenger_id: 'passenger-2',
          status: 'accepted',
          created_at: '2026-01-01T00:00:00.000Z',
        },
      ]);

      const count = await countPromise;
      expect(count).toBe(2);
    });

    it('traduz erro HTTP 401 em countAffectedPassengers para SessionExpiredError (CA13)', async () => {
      const countPromise = service.countAffectedPassengers('ride-with-passengers');

      const req = httpTesting.expectOne(
        `${restUrl}/ride_requests?ride_id=eq.ride-with-passengers&status=eq.accepted&select=*`,
      );
      req.flush({ message: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' });

      await expect(countPromise).rejects.toThrow(SessionExpiredError);
    });

    it('traduz erro HTTP 500 em countAffectedPassengers para mensagem amigável', async () => {
      const countPromise = service.countAffectedPassengers('ride-with-passengers');

      const req = httpTesting.expectOne(
        `${restUrl}/ride_requests?ride_id=eq.ride-with-passengers&status=eq.accepted&select=*`,
      );
      req.flush({ message: 'Server Error' }, { status: 500, statusText: 'Internal Server Error' });

      await expect(countPromise).rejects.toThrow(
        'Não foi possível verificar os passageiros afetados. Tente novamente.',
      );
    });

    it('ao cancelar carona com 2 ride_requests accepted consulta passageiros antes do PATCH e cria 2 notificações ride_cancelled (CA7, RN09)', async () => {
      currentUserSignal.set(driver('driver-female', 'female'));
      const openRide = ride('ride-with-2-passengers', {
        driver_id: 'driver-female',
        status: 'open',
      });

      const loadPromise = service.loadMyRides();
      httpTesting.expectOne(`${restUrl}/rides?select=*`).flush([openRide]);
      httpTesting
        .expectOne(`${restUrl}/users?select=*`)
        .flush([driver('driver-female', 'female')]);
      httpTesting
        .expectOne(`${restUrl}/vehicles?select=*`)
        .flush([{ id: 'vehicle-1', brand_model: 'Toyota Corolla', color: 'Prata' }]);
      httpTesting.expectOne(`${restUrl}/reviews?select=*`).flush([]);
      await loadPromise;

      const cancelPromise = service.cancelRide('ride-with-2-passengers');

      const requestsReq = httpTesting.expectOne(
        `${restUrl}/ride_requests?ride_id=eq.ride-with-2-passengers&status=eq.accepted&select=*`,
      );
      expect(requestsReq.request.method).toBe('GET');
      // TODO #4: ride_requests accepted existem apenas como seed/teste até a US05 (#4).
      requestsReq.flush([
        {
          id: 'req-1',
          ride_id: 'ride-with-2-passengers',
          passenger_id: 'passenger-1',
          status: 'accepted',
          created_at: '2026-01-01T00:00:00.000Z',
        },
        {
          id: 'req-2',
          ride_id: 'ride-with-2-passengers',
          passenger_id: 'passenger-2',
          status: 'accepted',
          created_at: '2026-01-01T00:00:00.000Z',
        },
      ]);

      await new Promise((resolve) => setTimeout(resolve, 0));

      const patchReq = httpTesting.expectOne(
        `${restUrl}/rides?id=eq.ride-with-2-passengers`,
      );
      expect(patchReq.request.method).toBe('PATCH');
      expect(patchReq.request.body).toEqual({ status: 'cancelled' });
      const updatedRide: Ride = { ...openRide, status: 'cancelled' };
      expect(patchReq.request.headers.get('Prefer')).toBe('return=representation');
      patchReq.flush([updatedRide]);

      await new Promise((resolve) => setTimeout(resolve, 0));

      const notifReqs = httpTesting.match(`${restUrl}/notifications`);
      expect(notifReqs.length).toBe(2);
      expect(notifReqs.map((r) => (r.request.body as Record<string, unknown>)['user_id'])).toEqual([
        'passenger-1',
        'passenger-2',
      ]);
      notifReqs.forEach((r) => {
        expect(r.request.method).toBe('POST');
        expect((r.request.body as Record<string, unknown>)['type']).toBe('ride_cancelled');
        expect((r.request.body as Record<string, unknown>)['ride_id']).toBe(
          'ride-with-2-passengers',
        );
        expect(r.request.headers.get('Prefer')).toBe('return=minimal');
        r.flush(null);
      });

      const result = await cancelPromise;
      expect(result.status).toBe('cancelled');
    });

    it('não faz PATCH em /rides quando a leitura de ride_requests falha em cancelRide', async () => {
      currentUserSignal.set(driver('driver-female', 'female'));
      const openRide = ride('ride-fail-requests', {
        driver_id: 'driver-female',
        status: 'open',
      });

      const loadPromise = service.loadMyRides();
      httpTesting.expectOne(`${restUrl}/rides?select=*`).flush([openRide]);
      httpTesting
        .expectOne(`${restUrl}/users?select=*`)
        .flush([driver('driver-female', 'female')]);
      httpTesting
        .expectOne(`${restUrl}/vehicles?select=*`)
        .flush([{ id: 'vehicle-1', brand_model: 'Toyota Corolla', color: 'Prata' }]);
      httpTesting.expectOne(`${restUrl}/reviews?select=*`).flush([]);
      await loadPromise;

      const cancelPromise = service.cancelRide('ride-fail-requests');

      const requestsReq = httpTesting.expectOne(
        `${restUrl}/ride_requests?ride_id=eq.ride-fail-requests&status=eq.accepted&select=*`,
      );
      requestsReq.flush(
        { message: 'Server Error' },
        { status: 500, statusText: 'Internal Server Error' },
      );

      await expect(cancelPromise).rejects.toThrow(
        'Não foi possível cancelar a carona. Tente novamente.',
      );
      httpTesting.expectNone(`${restUrl}/rides?id=eq.ride-fail-requests`);
      expect(service.openRides().map((r) => r.id)).toEqual(['ride-fail-requests']);
      expect(service.cancelledRides()).toEqual([]);
    });

    it('mantém openRides e cancelledRides inalterados e lança erro amigável em falha de rede/servidor (CA12)', async () => {
      currentUserSignal.set(driver('driver-female', 'female'));
      const openRide = ride('ride-fail-cancel', {
        driver_id: 'driver-female',
        status: 'open',
      });

      const loadPromise = service.loadMyRides();
      httpTesting.expectOne(`${restUrl}/rides?select=*`).flush([openRide]);
      httpTesting
        .expectOne(`${restUrl}/users?select=*`)
        .flush([driver('driver-female', 'female')]);
      httpTesting
        .expectOne(`${restUrl}/vehicles?select=*`)
        .flush([{ id: 'vehicle-1', brand_model: 'Toyota Corolla', color: 'Prata' }]);
      httpTesting.expectOne(`${restUrl}/reviews?select=*`).flush([]);
      await loadPromise;

      const cancelPromise = service.cancelRide('ride-fail-cancel');
      httpTesting
        .expectOne(`${restUrl}/ride_requests?ride_id=eq.ride-fail-cancel&status=eq.accepted&select=*`)
        .flush([]);
      await new Promise((resolve) => setTimeout(resolve, 0));

      const req = httpTesting.expectOne(`${restUrl}/rides?id=eq.ride-fail-cancel`);
      req.flush({ message: 'Server Error' }, { status: 500, statusText: 'Internal Server Error' });

      await expect(cancelPromise).rejects.toThrow(
        'Não foi possível cancelar a carona. Tente novamente.',
      );
      expect(service.openRides().map((r) => r.id)).toEqual(['ride-fail-cancel']);
      expect(service.cancelledRides()).toEqual([]);
    });

    it('traduz erro HTTP 401 ao cancelar para SessionExpiredError sem alterar o estado (CA13)', async () => {
      currentUserSignal.set(driver('driver-female', 'female'));
      const openRide = ride('ride-401-cancel', {
        driver_id: 'driver-female',
        status: 'open',
      });

      const loadPromise = service.loadMyRides();
      httpTesting.expectOne(`${restUrl}/rides?select=*`).flush([openRide]);
      httpTesting
        .expectOne(`${restUrl}/users?select=*`)
        .flush([driver('driver-female', 'female')]);
      httpTesting
        .expectOne(`${restUrl}/vehicles?select=*`)
        .flush([{ id: 'vehicle-1', brand_model: 'Toyota Corolla', color: 'Prata' }]);
      httpTesting.expectOne(`${restUrl}/reviews?select=*`).flush([]);
      await loadPromise;

      const cancelPromise = service.cancelRide('ride-401-cancel');
      httpTesting
        .expectOne(`${restUrl}/ride_requests?ride_id=eq.ride-401-cancel&status=eq.accepted&select=*`)
        .flush([]);
      await new Promise((resolve) => setTimeout(resolve, 0));

      const req = httpTesting.expectOne(`${restUrl}/rides?id=eq.ride-401-cancel`);
      req.flush({ message: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' });

      await expect(cancelPromise).rejects.toThrow(SessionExpiredError);
      expect(service.openRides().map((r) => r.id)).toEqual(['ride-401-cancel']);
    });
  });

  describe('getRideById', () => {
    it('retorna Ride hidratada com driver (nome, avatar, gênero e nota média) e vehicle sem placa quando encontrada (CA1)', async () => {
      const targetRide = ride('ride-123', {
        driver_id: 'driver-female',
        vehicle_id: 'vehicle-1',
        women_only: true,
      });

      const promise = service.getRideById('ride-123');

      const rideReq = httpTesting.expectOne(`${restUrl}/rides?id=eq.ride-123&select=*`);
      expect(rideReq.request.method).toBe('GET');
      rideReq.flush([targetRide]);

      await new Promise((resolve) => setTimeout(resolve, 0));

      httpTesting.expectOne(`${restUrl}/users?id=eq.driver-female&select=*`).flush([
        {
          ...driver('driver-female', 'female', 'Ana Souza'),
          avatar_url: 'https://example.com/ana.jpg',
        },
      ]);
      httpTesting
        .expectOne(`${restUrl}/vehicles?id=eq.vehicle-1&select=id,brand_model,color`)
        .flush([
          {
            id: 'vehicle-1',
            brand_model: 'Toyota Corolla',
            color: 'Prata',
            plate: 'ABC1D23',
          },
        ]);
      httpTesting.expectOne(`${restUrl}/reviews?reviewed_id=eq.driver-female&select=*`).flush([
        {
          id: 'review-1',
          ride_id: 'ride-reviewed-1',
          reviewer_id: 'passenger-1',
          reviewed_id: 'driver-female',
          rating: 4,
          created_at: '2099-01-01T00:00:00.000Z',
        },
        {
          id: 'review-2',
          ride_id: 'ride-reviewed-2',
          reviewer_id: 'passenger-2',
          reviewed_id: 'driver-female',
          rating: 5,
          created_at: '2099-01-02T00:00:00.000Z',
        },
      ]);

      const result = await promise;
      expect(result).toMatchObject({
        id: 'ride-123',
        women_only: true,
        driver: {
          id: 'driver-female',
          name: 'Ana Souza',
          gender: 'female',
          avatar_url: 'https://example.com/ana.jpg',
          average_rating: 4.5,
        },
        vehicle: {
          id: 'vehicle-1',
          brand_model: 'Toyota Corolla',
          color: 'Prata',
        },
      });
      expect(result?.vehicle).not.toHaveProperty('plate');
    });

    it('retorna null quando a carona não existe (resposta vazia) (CA3)', async () => {
      const promise = service.getRideById('999999');

      const req = httpTesting.expectOne(`${restUrl}/rides?id=eq.999999&select=*`);
      req.flush([]);

      await expect(promise).resolves.toBeNull();
    });

    it('retorna null quando a API responde HTTP 404 (CA3)', async () => {
      const promise = service.getRideById('999999');

      const req = httpTesting.expectOne(`${restUrl}/rides?id=eq.999999&select=*`);
      req.flush({ message: 'Not Found' }, { status: 404, statusText: 'Not Found' });

      await expect(promise).resolves.toBeNull();
    });

    it('lança SessionExpiredError quando a API responde HTTP 401 (CA7)', async () => {
      const promise = service.getRideById('ride-123');

      const req = httpTesting.expectOne(`${restUrl}/rides?id=eq.ride-123&select=*`);
      req.flush({ message: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' });

      await expect(promise).rejects.toThrow(SessionExpiredError);
    });

    it('propaga erro em HTTP 500 ou falha de rede (CA6)', async () => {
      const serverErrorPromise = service.getRideById('ride-123');
      const serverReq = httpTesting.expectOne(`${restUrl}/rides?id=eq.ride-123&select=*`);
      serverReq.flush(
        { message: 'Internal Server Error' },
        { status: 500, statusText: 'Internal Server Error' },
      );

      await expect(serverErrorPromise).rejects.toMatchObject({ status: 500 });

      const networkErrorPromise = service.getRideById('ride-123');
      const networkReq = httpTesting.expectOne(`${restUrl}/rides?id=eq.ride-123&select=*`);
      networkReq.error(new ProgressEvent('error'));

      await expect(networkErrorPromise).rejects.toBeDefined();
    });
  });

  describe('startRide e completeRide (CA7, CA8, CA13)', () => {
    it('startRide faz PATCH para in_progress e atualiza openRides e inProgressRides somente após confirmação (CA7)', async () => {
      currentUserSignal.set(driver('driver-female', 'female'));
      const openRide = ride('ride-to-start', {
        driver_id: 'driver-female',
        status: 'open',
      });

      const loadPromise = service.loadMyRides();
      httpTesting.expectOne(`${restUrl}/rides?select=*`).flush([openRide]);
      httpTesting
        .expectOne(`${restUrl}/users?select=*`)
        .flush([driver('driver-female', 'female')]);
      httpTesting
        .expectOne(`${restUrl}/vehicles?select=*`)
        .flush([{ id: 'vehicle-1', brand_model: 'Toyota Corolla', color: 'Prata' }]);
      httpTesting.expectOne(`${restUrl}/reviews?select=*`).flush([]);
      await loadPromise;

      const startPromise = service.startRide('ride-to-start');

      // Sem atualização otimista antes da confirmação
      expect(service.openRides().map((r) => r.id)).toEqual(['ride-to-start']);
      expect(service.inProgressRides()).toEqual([]);

      const req = httpTesting.expectOne(`${restUrl}/rides?id=eq.ride-to-start`);
      expect(req.request.method).toBe('PATCH');
      expect(req.request.headers.get('Prefer')).toBe('return=representation');
      expect(req.request.body).toEqual({ status: 'in_progress' });

      const updatedRide: Ride = { ...openRide, status: 'in_progress' };
      req.flush([updatedRide]);

      const result = await startPromise;
      expect(result.status).toBe('in_progress');
      expect(service.openRides()).toEqual([]);
      expect(service.inProgressRides().map((r) => r.id)).toEqual(['ride-to-start']);
    });

    it('completeRide faz PATCH para completed e move a carona para completedRides após confirmação (CA8)', async () => {
      currentUserSignal.set(driver('driver-female', 'female'));
      const inProgressRide = ride('ride-to-complete', {
        driver_id: 'driver-female',
        status: 'in_progress',
      });

      const loadPromise = service.loadMyRides();
      httpTesting.expectOne(`${restUrl}/rides?select=*`).flush([inProgressRide]);
      httpTesting
        .expectOne(`${restUrl}/users?select=*`)
        .flush([driver('driver-female', 'female')]);
      httpTesting
        .expectOne(`${restUrl}/vehicles?select=*`)
        .flush([{ id: 'vehicle-1', brand_model: 'Toyota Corolla', color: 'Prata' }]);
      httpTesting.expectOne(`${restUrl}/reviews?select=*`).flush([]);
      await loadPromise;

      const completePromise = service.completeRide('ride-to-complete');

      expect(service.inProgressRides().map((r) => r.id)).toEqual(['ride-to-complete']);
      expect(service.completedRides()).toEqual([]);

      const req = httpTesting.expectOne(`${restUrl}/rides?id=eq.ride-to-complete`);
      expect(req.request.method).toBe('PATCH');
      expect(req.request.headers.get('Prefer')).toBe('return=representation');
      expect(req.request.body).toEqual({ status: 'completed' });

      const updatedRide: Ride = { ...inProgressRide, status: 'completed' };
      req.flush([updatedRide]);

      const result = await completePromise;
      expect(result.status).toBe('completed');
      expect(service.inProgressRides()).toEqual([]);
      expect(service.completedRides().map((r) => r.id)).toEqual(['ride-to-complete']);
    });

    it('preserva estado e traduz falhas de sessão (401) e rede/servidor em startRide e completeRide (CA13)', async () => {
      currentUserSignal.set(driver('driver-female', 'female'));
      const openRide = ride('ride-err-1', { driver_id: 'driver-female', status: 'open' });
      const inProgressRide = ride('ride-err-2', {
        driver_id: 'driver-female',
        status: 'in_progress',
      });

      const loadPromise = service.loadMyRides();
      httpTesting.expectOne(`${restUrl}/rides?select=*`).flush([openRide, inProgressRide]);
      httpTesting
        .expectOne(`${restUrl}/users?select=*`)
        .flush([driver('driver-female', 'female')]);
      httpTesting
        .expectOne(`${restUrl}/vehicles?select=*`)
        .flush([{ id: 'vehicle-1', brand_model: 'Toyota Corolla', color: 'Prata' }]);
      httpTesting.expectOne(`${restUrl}/reviews?select=*`).flush([]);
      await loadPromise;

      const start401Promise = service.startRide('ride-err-1');
      httpTesting
        .expectOne(`${restUrl}/rides?id=eq.ride-err-1`)
        .flush({ message: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' });
      await expect(start401Promise).rejects.toBeInstanceOf(SessionExpiredError);
      expect(service.openRides().map((r) => r.id)).toEqual(['ride-err-1']);

      const complete500Promise = service.completeRide('ride-err-2');
      httpTesting
        .expectOne(`${restUrl}/rides?id=eq.ride-err-2`)
        .flush({ message: 'Server Error' }, { status: 500, statusText: 'Internal Server Error' });
      await expect(complete500Promise).rejects.toThrow(
        'Não foi possível finalizar a carona. Tente novamente.',
      );
      expect(service.inProgressRides().map((r) => r.id)).toEqual(['ride-err-2']);
    });
  });

  describe('cache offline (CA4)', () => {
    it('deve persistir myRides no localStorage ao carregar online e fazer fallback quando offline', async () => {
      const driverRide = ride('ride-cached-1', { driver_id: 'driver-female', status: 'open' });

      const loadPromise = service.loadMyRides();
      httpTesting.expectOne(`${restUrl}/rides?select=*`).flush([driverRide]);
      httpTesting
        .expectOne(`${restUrl}/users?select=*`)
        .flush([driver('driver-female', 'female')]);
      httpTesting
        .expectOne(`${restUrl}/vehicles?select=*`)
        .flush([{ id: 'vehicle-1', brand_model: 'Toyota Corolla', color: 'Prata' }]);
      httpTesting.expectOne(`${restUrl}/reviews?select=*`).flush([]);
      await loadPromise;

      expect(offlineCache.getMyRides('driver-female')?.map((r) => r.id)).toEqual([
        'ride-cached-1',
      ]);

      isOfflineSignal.set(true);
      const offlineRides = await service.loadMyRides();
      httpTesting.expectNone(`${restUrl}/rides?select=*`);
      expect(offlineRides.map((r) => r.id)).toEqual(['ride-cached-1']);
      expect(service.myRides().map((r) => r.id)).toEqual(['ride-cached-1']);
    });

    it('deve persistir detalhe da carona em getRideById online e retornar do cache quando offline', async () => {
      const detailRide = ride('ride-detail-1', { driver_id: 'driver-female', status: 'open' });

      const onlinePromise = service.getRideById('ride-detail-1');
      httpTesting.expectOne(`${restUrl}/rides?id=eq.ride-detail-1&select=*`).flush([detailRide]);
      await Promise.resolve();
      httpTesting
        .expectOne(`${restUrl}/users?id=eq.driver-female&select=*`)
        .flush([driver('driver-female', 'female')]);
      httpTesting
        .expectOne(`${restUrl}/vehicles?id=eq.vehicle-1&select=id,brand_model,color`)
        .flush([{ id: 'vehicle-1', brand_model: 'Toyota Corolla', color: 'Prata' }]);
      httpTesting.expectOne(`${restUrl}/reviews?reviewed_id=eq.driver-female&select=*`).flush([]);
      const onlineResult = await onlinePromise;

      expect(onlineResult?.id).toBe('ride-detail-1');
      expect(offlineCache.getRideDetail('driver-female', 'ride-detail-1')?.id).toBe(
        'ride-detail-1',
      );

      isOfflineSignal.set(true);
      const offlineResult = await service.getRideById('ride-detail-1');
      httpTesting.expectNone(`${restUrl}/rides?id=eq.ride-detail-1&select=*`);
      expect(offlineResult?.id).toBe('ride-detail-1');
    });
  });
});
