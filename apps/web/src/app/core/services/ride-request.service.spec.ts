import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { RideRequest } from '../models/ride-request.model';
import { Ride } from '../models/ride.model';
import { User } from '../models/user.model';
import { AuthService } from './auth.service';
import { NetworkStatusService } from './network-status.service';
import { NotificationService } from './notification.service';
import { OfflineCacheService } from './offline-cache.service';
import { calculateRequestExpiresAt, RideRequestService } from './ride-request.service';
import { SessionExpiredError } from './ride.service';

describe('RideRequestService', () => {
  let service: RideRequestService;
  let httpTesting: HttpTestingController;
  let offlineCache: OfflineCacheService;
  let currentUserSignal: ReturnType<typeof signal<User | null>>;
  let isOfflineSignal: ReturnType<typeof signal<boolean>>;
  const requestsUrl = `${environment.supabaseUrl}/rest/v1/ride_requests`;
  const validatePinRpcUrl = `${environment.supabaseUrl}/rest/v1/rpc/validate_boarding_pin`;

  let notificationServiceMock: {
    notifyRequestReceived: ReturnType<typeof vi.fn>;
    notifyRequestRejected: ReturnType<typeof vi.fn>;
    notifyRequestExpired: ReturnType<typeof vi.fn>;
    notifyBookingCancelled: ReturnType<typeof vi.fn>;
  };

  const passengerUser: User = {
    id: 'passenger-1',
    name: 'Ana Paula',
    email: 'ana@utfpr.edu.br',
    gender: 'female',
    created_at: '2026-01-01T00:00:00.000Z',
  };

  const sampleRide: Ride = {
    id: 'ride-1',
    driver_id: 'driver-1',
    vehicle_id: 'veh-1',
    origin: 'UTFPR Campus',
    destination: 'Terminal Central',
    departure_time: '2026-12-10T18:00:00.000Z',
    total_seats: 4,
    available_seats: 2,
    meeting_point: 'Portaria Principal',
    women_only: false,
    status: 'open',
    created_at: '2026-12-01T00:00:00.000Z',
  };

  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-05T12:00:00.000Z'));

    currentUserSignal = signal<User | null>(passengerUser);
    isOfflineSignal = signal<boolean>(false);
    notificationServiceMock = {
      notifyRequestReceived: vi.fn().mockResolvedValue({
        id: 'notif-1',
        user_id: 'driver-1',
        ride_id: 'ride-1',
        type: 'request_received',
        message: 'Ana Paula solicitou vaga',
        read_at: null,
        created_at: '2026-12-05T12:00:00.000Z',
      }),
      notifyRequestRejected: vi.fn().mockResolvedValue({
        id: 'notif-rejected',
        user_id: 'passenger-1',
        ride_id: 'ride-1',
        type: 'request_rejected',
        message: 'Sua solicitação foi recusada',
        read_at: null,
        created_at: '2026-12-05T12:00:00.000Z',
      }),
      notifyRequestExpired: vi.fn().mockResolvedValue({
        id: 'notif-2',
        user_id: 'passenger-1',
        ride_id: 'ride-1',
        type: 'request_expired',
        message: 'Sua solicitação expirou',
        read_at: null,
        created_at: '2026-12-05T12:00:00.000Z',
      }),
      notifyBookingCancelled: vi.fn().mockResolvedValue({
        id: 'notif-cancelled',
        user_id: 'driver-1',
        ride_id: 'ride-1',
        type: 'booking_cancelled',
        message: 'Ana Paula cancelou a reserva',
        read_at: null,
        created_at: '2026-12-05T12:00:00.000Z',
      }),
    };

    TestBed.configureTestingModule({
      providers: [
        RideRequestService,
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: AuthService,
          useValue: { currentUser: currentUserSignal },
        },
        {
          provide: NotificationService,
          useValue: notificationServiceMock,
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

    service = TestBed.inject(RideRequestService);
    httpTesting = TestBed.inject(HttpTestingController);
    offlineCache = TestBed.inject(OfflineCacheService);
  });

  afterEach(() => {
    httpTesting.verify();
    vi.useRealTimers();
    localStorage.clear();
  });

  describe('calculateRequestExpiresAt (RN22)', () => {
    const now = new Date('2026-12-05T12:00:00.000Z');

    it('calcula +24h quando falta mais de 48h para a partida (>48h)', () => {
      const departure = new Date(now.getTime() + 49 * 60 * 60 * 1000).toISOString();
      const expiresAt = calculateRequestExpiresAt(departure, now);
      expect(expiresAt).toBe(new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString());
    });

    it('calcula +6h quando falta entre 12h e 48h para a partida (12h–48h)', () => {
      const departure48h = new Date(now.getTime() + 48 * 60 * 60 * 1000).toISOString();
      const departure12h = new Date(now.getTime() + 12 * 60 * 60 * 1000).toISOString();

      expect(calculateRequestExpiresAt(departure48h, now)).toBe(
        new Date(now.getTime() + 6 * 60 * 60 * 1000).toISOString(),
      );
      expect(calculateRequestExpiresAt(departure12h, now)).toBe(
        new Date(now.getTime() + 6 * 60 * 60 * 1000).toISOString(),
      );
    });

    it('calcula +1h quando falta entre 2h e 12h para a partida (2h–12h)', () => {
      const departure6h = new Date(now.getTime() + 6 * 60 * 60 * 1000).toISOString();
      const departure2h = new Date(now.getTime() + 2 * 60 * 60 * 1000).toISOString();

      expect(calculateRequestExpiresAt(departure6h, now)).toBe(
        new Date(now.getTime() + 1 * 60 * 60 * 1000).toISOString(),
      );
      expect(calculateRequestExpiresAt(departure2h, now)).toBe(
        new Date(now.getTime() + 1 * 60 * 60 * 1000).toISOString(),
      );
    });

    it('calcula +15min quando falta menos de 2h para a partida (<2h)', () => {
      const departure90m = new Date(now.getTime() + 90 * 60 * 1000).toISOString();
      const expiresAt = calculateRequestExpiresAt(departure90m, now);
      expect(expiresAt).toBe(new Date(now.getTime() + 15 * 60 * 1000).toISOString());
    });
  });

  describe('createRequest (CA1)', () => {
    it('cria solicitação pending com expires_at da RN22, envia request_received e atualiza signal', async () => {
      const promise = service.createRequest(sampleRide);

      const req = httpTesting.expectOne(requestsUrl);
      expect(req.request.method).toBe('POST');
      expect(req.request.headers.get('Prefer')).toBe('return=representation');

      const expectedExpiresAt = calculateRequestExpiresAt(
        sampleRide.departure_time,
        new Date('2026-12-05T12:00:00.000Z'),
      );
      expect(req.request.body).toEqual({
        ride_id: 'ride-1',
        passenger_id: 'passenger-1',
        status: 'pending',
        expires_at: expectedExpiresAt,
      });

      const createdRow = {
        id: 'req-1',
        ride_id: 'ride-1',
        passenger_id: 'passenger-1',
        status: 'pending',
        expires_at: expectedExpiresAt,
        created_at: '2026-12-05T12:00:00.000Z',
        validated_at: null,
      };
      req.flush([createdRow]);

      const result = await promise;
      expect(result).toEqual(createdRow);
      expect(notificationServiceMock.notifyRequestReceived).toHaveBeenCalledWith(
        sampleRide,
        'Ana Paula',
      );
      expect(service.passengerRequests().some((r) => r.id === 'req-1')).toBe(true);
    });

    it('lança erro quando não há usuário autenticado', async () => {
      currentUserSignal.set(null);
      await expect(service.createRequest(sampleRide)).rejects.toThrow('Usuário não autenticado');
      httpTesting.expectNone(requestsUrl);
    });

    it('lança SessionExpiredError quando o servidor responde 401 (CA13)', async () => {
      const promise = service.createRequest(sampleRide);

      const req = httpTesting.expectOne(requestsUrl);
      req.flush({ message: 'JWT expired' }, { status: 401, statusText: 'Unauthorized' });

      await expect(promise).rejects.toBeInstanceOf(SessionExpiredError);
      expect(notificationServiceMock.notifyRequestReceived).not.toHaveBeenCalled();
    });

    it('conclui criação da solicitação mesmo se a notificação falhar sem ser 401', async () => {
      notificationServiceMock.notifyRequestReceived.mockRejectedValueOnce(new Error('RLS 403'));
      const promise = service.createRequest(sampleRide);

      const req = httpTesting.expectOne(requestsUrl);
      const createdRow: RideRequest = {
        id: 'req-notif-fail',
        ride_id: 'ride-1',
        passenger_id: 'passenger-1',
        status: 'pending',
        expires_at: '2026-12-06T12:00:00.000Z',
        created_at: '2026-12-05T12:00:00.000Z',
        validated_at: null,
      };
      req.flush([createdRow]);

      await expect(promise).resolves.toEqual(createdRow);
      expect(service.passengerRequests().some((r) => r.id === 'req-notif-fail')).toBe(true);
    });
  });

  describe('loadPassengerRequests e expiração automática (CA11)', () => {
    it('carrega solicitações do passageiro, normaliza pin_code e expira pendentes vencidas com notificação', async () => {
      const promise = service.loadPassengerRequests();

      const req = httpTesting.expectOne((r) => r.url === requestsUrl && r.method === 'GET');
      expect(req.request.params.get('passenger_id')).toBe('eq.passenger-1');

      req.flush([
        {
          id: 'req-expired',
          ride_id: 'ride-1',
          passenger_id: 'passenger-1',
          status: 'pending',
          expires_at: '2026-12-05T11:59:00.000Z',
          created_at: '2026-12-05T10:00:00.000Z',
          validated_at: null,
          ride: sampleRide,
          pin: null,
        },
        {
          id: 'req-accepted',
          ride_id: 'ride-2',
          passenger_id: 'passenger-1',
          status: 'accepted',
          expires_at: '2026-12-05T18:00:00.000Z',
          created_at: '2026-12-05T10:00:00.000Z',
          validated_at: null,
          ride: { ...sampleRide, id: 'ride-2' },
          pin: {
            request_id: 'req-accepted',
            passenger_id: 'passenger-1',
            pin_code: '4829',
            created_at: '2026-12-05T10:30:00.000Z',
          },
        },
        {
          id: 'req-valid-pending',
          ride_id: 'ride-3',
          passenger_id: 'passenger-1',
          status: 'pending',
          expires_at: '2026-12-05T15:00:00.000Z',
          created_at: '2026-12-05T11:00:00.000Z',
          validated_at: null,
          ride: { ...sampleRide, id: 'ride-3' },
          pin: null,
        },
      ]);

      await Promise.resolve();

      const patchReq = httpTesting.expectOne((r) => r.url === requestsUrl && r.method === 'PATCH');
      expect(patchReq.request.params.get('id')).toBe('eq.req-expired');
      expect(patchReq.request.body).toEqual({ status: 'expired' });
      patchReq.flush([
        {
          id: 'req-expired',
          ride_id: 'ride-1',
          passenger_id: 'passenger-1',
          status: 'expired',
          expires_at: '2026-12-05T11:59:00.000Z',
          created_at: '2026-12-05T10:00:00.000Z',
          validated_at: null,
        },
      ]);

      const result = await promise;
      expect(result.find((r) => r.id === 'req-expired')?.status).toBe('expired');
      expect(result.find((r) => r.id === 'req-accepted')?.pin_code).toBe('4829');
      expect(result.find((r) => r.id === 'req-valid-pending')?.status).toBe('pending');

      expect(notificationServiceMock.notifyRequestExpired).toHaveBeenCalledTimes(1);
      expect(notificationServiceMock.notifyRequestExpired).toHaveBeenCalledWith(
        sampleRide,
        'passenger-1',
      );
      expect(service.passengerRequests().find((r) => r.id === 'req-expired')?.status).toBe(
        'expired',
      );
    });
  });

  describe('loadDriverRequests e expiração automática (CA11)', () => {
    it('carrega solicitações da carona para o motorista e expira pendentes vencidas', async () => {
      const promise = service.loadDriverRequests(sampleRide);

      const req = httpTesting.expectOne((r) => r.url === requestsUrl && r.method === 'GET');
      expect(req.request.params.get('ride_id')).toBe('eq.ride-1');

      req.flush([
        {
          id: 'req-driver-expired',
          ride_id: 'ride-1',
          passenger_id: 'passenger-2',
          status: 'pending',
          expires_at: '2026-12-05T11:00:00.000Z',
          created_at: '2026-12-05T09:00:00.000Z',
          validated_at: null,
          passenger: {
            id: 'passenger-2',
            name: 'Carlos',
            gender: 'male',
          },
        },
      ]);

      await Promise.resolve();

      const patchReq = httpTesting.expectOne((r) => r.url === requestsUrl && r.method === 'PATCH');
      expect(patchReq.request.params.get('id')).toBe('eq.req-driver-expired');
      expect(patchReq.request.body).toEqual({ status: 'expired' });
      patchReq.flush([
        {
          id: 'req-driver-expired',
          ride_id: 'ride-1',
          passenger_id: 'passenger-2',
          status: 'expired',
          expires_at: '2026-12-05T11:00:00.000Z',
          created_at: '2026-12-05T09:00:00.000Z',
          validated_at: null,
        },
      ]);

      const result = await promise;
      expect(result[0].status).toBe('expired');
      expect(notificationServiceMock.notifyRequestExpired).toHaveBeenCalledWith(
        sampleRide,
        'passenger-2',
      );
      expect(service.driverRequestsByRide()['ride-1'][0].status).toBe('expired');
    });
  });

  describe('acceptRequest (CA3, CA12, CA13)', () => {
    it('faz PATCH para accepted, atualiza driverRequestsByRide após confirmação e retorna a solicitação', async () => {
      const driverUser: User = {
        ...passengerUser,
        id: 'driver-1',
        name: 'Carlos Motorista',
      };
      currentUserSignal.set(driverUser);

      const loadPromise = service.loadDriverRequests(sampleRide);
      httpTesting.expectOne((r) => r.url === requestsUrl && r.method === 'GET').flush([
        {
          id: 'req-1',
          ride_id: 'ride-1',
          passenger_id: 'passenger-1',
          status: 'pending',
          expires_at: '2026-12-05T18:00:00.000Z',
          created_at: '2026-12-05T11:00:00.000Z',
          validated_at: null,
          passenger: { id: 'passenger-1', name: 'Ana Paula', gender: 'female' },
        },
      ]);
      await loadPromise;

      const acceptPromise = service.acceptRequest('req-1', sampleRide);

      // Sem atualização otimista antes da resposta do servidor
      expect(service.driverRequestsByRide()['ride-1'][0].status).toBe('pending');

      const patchReq = httpTesting.expectOne((r) => r.url === requestsUrl && r.method === 'PATCH');
      expect(patchReq.request.params.get('id')).toBe('eq.req-1');
      expect(patchReq.request.headers.get('Prefer')).toBe('return=representation');
      expect(patchReq.request.body).toEqual({ status: 'accepted' });

      const acceptedRow = {
        id: 'req-1',
        ride_id: 'ride-1',
        passenger_id: 'passenger-1',
        status: 'accepted',
        expires_at: '2026-12-05T18:00:00.000Z',
        created_at: '2026-12-05T11:00:00.000Z',
        validated_at: null,
      };
      patchReq.flush([acceptedRow]);

      const result = await acceptPromise;
      expect(result).toEqual(acceptedRow);
      expect(service.driverRequestsByRide()['ride-1'][0].status).toBe('accepted');
    });

    it('mapeia erro de última vaga disputada do banco para "Esta carona não possui mais vagas disponíveis" e preserva estado (CA12)', async () => {
      currentUserSignal.set({ ...passengerUser, id: 'driver-1' });

      const loadPromise = service.loadDriverRequests(sampleRide);
      httpTesting.expectOne((r) => r.url === requestsUrl && r.method === 'GET').flush([
        {
          id: 'req-1',
          ride_id: 'ride-1',
          passenger_id: 'passenger-1',
          status: 'pending',
          expires_at: '2026-12-05T18:00:00.000Z',
          created_at: '2026-12-05T11:00:00.000Z',
          validated_at: null,
        },
      ]);
      await loadPromise;

      const acceptPromise = service.acceptRequest('req-1', sampleRide);
      const patchReq = httpTesting.expectOne((r) => r.url === requestsUrl && r.method === 'PATCH');
      patchReq.flush(
        { code: 'P0001', message: 'Esta carona não possui mais vagas disponíveis' },
        { status: 400, statusText: 'Bad Request' },
      );

      await expect(acceptPromise).rejects.toThrow('Esta carona não possui mais vagas disponíveis');
      expect(service.driverRequestsByRide()['ride-1'][0].status).toBe('pending');
    });

    it('também mapeia erro de última vaga em createRequest para "Esta carona não possui mais vagas disponíveis" (CA12)', async () => {
      const promise = service.createRequest(sampleRide);
      const req = httpTesting.expectOne(requestsUrl);
      req.flush(
        { code: 'P0001', message: 'Esta carona não possui mais vagas disponíveis' },
        { status: 400, statusText: 'Bad Request' },
      );

      await expect(promise).rejects.toThrow('Esta carona não possui mais vagas disponíveis');
      expect(notificationServiceMock.notifyRequestReceived).not.toHaveBeenCalled();
    });

    it('lança SessionExpiredError em HTTP 401 ao aceitar sem alterar estado (CA13)', async () => {
      currentUserSignal.set({ ...passengerUser, id: 'driver-1' });
      const acceptPromise = service.acceptRequest('req-1', sampleRide);
      const patchReq = httpTesting.expectOne((r) => r.url === requestsUrl && r.method === 'PATCH');
      patchReq.flush({ message: 'JWT expired' }, { status: 401, statusText: 'Unauthorized' });

      await expect(acceptPromise).rejects.toBeInstanceOf(SessionExpiredError);
    });
  });

  describe('rejectRequest (CA4, CA13)', () => {
    it('faz PATCH para rejected, envia notificação request_rejected e atualiza driverRequestsByRide após confirmação', async () => {
      currentUserSignal.set({ ...passengerUser, id: 'driver-1' });

      const loadPromise = service.loadDriverRequests(sampleRide);
      httpTesting.expectOne((r) => r.url === requestsUrl && r.method === 'GET').flush([
        {
          id: 'req-1',
          ride_id: 'ride-1',
          passenger_id: 'passenger-1',
          status: 'pending',
          expires_at: '2026-12-05T18:00:00.000Z',
          created_at: '2026-12-05T11:00:00.000Z',
          validated_at: null,
        },
      ]);
      await loadPromise;

      const rejectPromise = service.rejectRequest('req-1', sampleRide);

      expect(service.driverRequestsByRide()['ride-1'][0].status).toBe('pending');

      const patchReq = httpTesting.expectOne((r) => r.url === requestsUrl && r.method === 'PATCH');
      expect(patchReq.request.params.get('id')).toBe('eq.req-1');
      expect(patchReq.request.body).toEqual({ status: 'rejected' });
      patchReq.flush([
        {
          id: 'req-1',
          ride_id: 'ride-1',
          passenger_id: 'passenger-1',
          status: 'rejected',
          expires_at: '2026-12-05T18:00:00.000Z',
          created_at: '2026-12-05T11:00:00.000Z',
          validated_at: null,
        },
      ]);

      const result = await rejectPromise;
      expect(result.status).toBe('rejected');
      expect(notificationServiceMock.notifyRequestRejected).toHaveBeenCalledWith(
        sampleRide,
        'passenger-1',
      );
      expect(service.driverRequestsByRide()['ride-1'][0].status).toBe('rejected');
    });

    it('preserva estado e não notifica em falha de rede ao recusar (CA13)', async () => {
      currentUserSignal.set({ ...passengerUser, id: 'driver-1' });
      const loadPromise = service.loadDriverRequests(sampleRide);
      httpTesting.expectOne((r) => r.url === requestsUrl && r.method === 'GET').flush([
        {
          id: 'req-1',
          ride_id: 'ride-1',
          passenger_id: 'passenger-1',
          status: 'pending',
          expires_at: '2026-12-05T18:00:00.000Z',
          created_at: '2026-12-05T11:00:00.000Z',
          validated_at: null,
        },
      ]);
      await loadPromise;

      const rejectPromise = service.rejectRequest('req-1', sampleRide);
      const patchReq = httpTesting.expectOne((r) => r.url === requestsUrl && r.method === 'PATCH');
      patchReq.error(new ProgressEvent('error'));

      await expect(rejectPromise).rejects.toThrow('Não foi possível recusar a solicitação. Tente novamente.');
      expect(notificationServiceMock.notifyRequestRejected).not.toHaveBeenCalled();
      expect(service.driverRequestsByRide()['ride-1'][0].status).toBe('pending');
    });
  });

  describe('cancelRequest (CA9, CA10, CA13)', () => {
    it('cancela solicitação pending sem enviar notificação booking_cancelled (CA9)', async () => {
      const loadPromise = service.loadPassengerRequests();
      httpTesting.expectOne((r) => r.url === requestsUrl && r.method === 'GET').flush([
        {
          id: 'req-pending',
          ride_id: 'ride-1',
          passenger_id: 'passenger-1',
          status: 'pending',
          expires_at: '2026-12-05T18:00:00.000Z',
          created_at: '2026-12-05T11:00:00.000Z',
          validated_at: null,
          ride: sampleRide,
          pin: null,
        },
      ]);
      await loadPromise;

      const pendingReq = service.passengerRequests()[0];
      const cancelPromise = service.cancelRequest(pendingReq);

      expect(service.passengerRequests()[0].status).toBe('pending');

      const patchReq = httpTesting.expectOne((r) => r.url === requestsUrl && r.method === 'PATCH');
      expect(patchReq.request.params.get('id')).toBe('eq.req-pending');
      expect(patchReq.request.body).toEqual({ status: 'cancelled' });
      patchReq.flush([
        {
          id: 'req-pending',
          ride_id: 'ride-1',
          passenger_id: 'passenger-1',
          status: 'cancelled',
          expires_at: '2026-12-05T18:00:00.000Z',
          created_at: '2026-12-05T11:00:00.000Z',
          validated_at: null,
        },
      ]);

      const result = await cancelPromise;
      expect(result.status).toBe('cancelled');
      expect(notificationServiceMock.notifyBookingCancelled).not.toHaveBeenCalled();
      expect(service.passengerRequests()[0].status).toBe('cancelled');
    });

    it('cancela reserva accepted e envia notificação booking_cancelled ao motorista (CA10)', async () => {
      const loadPromise = service.loadPassengerRequests();
      httpTesting.expectOne((r) => r.url === requestsUrl && r.method === 'GET').flush([
        {
          id: 'req-accepted',
          ride_id: 'ride-1',
          passenger_id: 'passenger-1',
          status: 'accepted',
          expires_at: '2026-12-05T18:00:00.000Z',
          created_at: '2026-12-05T11:00:00.000Z',
          validated_at: null,
          ride: sampleRide,
          pin: {
            request_id: 'req-accepted',
            passenger_id: 'passenger-1',
            pin_code: '1234',
            created_at: '2026-12-05T11:30:00.000Z',
          },
        },
      ]);
      await loadPromise;

      const acceptedReq = service.passengerRequests()[0];
      const cancelPromise = service.cancelRequest(acceptedReq);

      const patchReq = httpTesting.expectOne((r) => r.url === requestsUrl && r.method === 'PATCH');
      expect(patchReq.request.body).toEqual({ status: 'cancelled' });
      patchReq.flush([
        {
          id: 'req-accepted',
          ride_id: 'ride-1',
          passenger_id: 'passenger-1',
          status: 'cancelled',
          expires_at: '2026-12-05T18:00:00.000Z',
          created_at: '2026-12-05T11:00:00.000Z',
          validated_at: null,
        },
      ]);

      const result = await cancelPromise;
      expect(result.status).toBe('cancelled');
      expect(notificationServiceMock.notifyBookingCancelled).toHaveBeenCalledWith(
        sampleRide,
        'Ana Paula',
      );
      expect(service.passengerRequests()[0].status).toBe('cancelled');
    });

    it('preserva estado e lança SessionExpiredError em 401 ao cancelar (CA13)', async () => {
      const loadPromise = service.loadPassengerRequests();
      httpTesting.expectOne((r) => r.url === requestsUrl && r.method === 'GET').flush([
        {
          id: 'req-accepted',
          ride_id: 'ride-1',
          passenger_id: 'passenger-1',
          status: 'accepted',
          expires_at: '2026-12-05T18:00:00.000Z',
          created_at: '2026-12-05T11:00:00.000Z',
          validated_at: null,
          ride: sampleRide,
          pin: null,
        },
      ]);
      await loadPromise;

      const cancelPromise = service.cancelRequest(service.passengerRequests()[0]);
      const patchReq = httpTesting.expectOne((r) => r.url === requestsUrl && r.method === 'PATCH');
      patchReq.flush({ message: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' });

      await expect(cancelPromise).rejects.toBeInstanceOf(SessionExpiredError);
      expect(notificationServiceMock.notifyBookingCancelled).not.toHaveBeenCalled();
      expect(service.passengerRequests()[0].status).toBe('accepted');
    });
  });

  describe('validateBoardingPin (CA5, CA6, CA13)', () => {
    it('chama RPC validate_boarding_pin e marca validated_at no signal quando retorna true (CA5)', async () => {
      currentUserSignal.set({ ...passengerUser, id: 'driver-1' });

      const loadPromise = service.loadDriverRequests(sampleRide);
      httpTesting.expectOne((r) => r.url === requestsUrl && r.method === 'GET').flush([
        {
          id: 'req-accepted',
          ride_id: 'ride-1',
          passenger_id: 'passenger-1',
          status: 'accepted',
          expires_at: '2026-12-05T18:00:00.000Z',
          created_at: '2026-12-05T11:00:00.000Z',
          validated_at: null,
        },
      ]);
      await loadPromise;

      const validatePromise = service.validateBoardingPin('req-accepted', 'ride-1', '4829');

      expect(service.driverRequestsByRide()['ride-1'][0].validated_at).toBeNull();

      const rpcReq = httpTesting.expectOne(validatePinRpcUrl);
      expect(rpcReq.request.method).toBe('POST');
      expect(rpcReq.request.body).toEqual({
        p_request_id: 'req-accepted',
        p_pin: '4829',
      });
      rpcReq.flush(true);

      const isValid = await validatePromise;
      expect(isValid).toBe(true);
      expect(service.driverRequestsByRide()['ride-1'][0].validated_at).toBeTruthy();
    });

    it('retorna false e mantém validated_at nulo quando RPC retorna false (CA6)', async () => {
      currentUserSignal.set({ ...passengerUser, id: 'driver-1' });

      const loadPromise = service.loadDriverRequests(sampleRide);
      httpTesting.expectOne((r) => r.url === requestsUrl && r.method === 'GET').flush([
        {
          id: 'req-accepted',
          ride_id: 'ride-1',
          passenger_id: 'passenger-1',
          status: 'accepted',
          expires_at: '2026-12-05T18:00:00.000Z',
          created_at: '2026-12-05T11:00:00.000Z',
          validated_at: null,
        },
      ]);
      await loadPromise;

      const validatePromise = service.validateBoardingPin('req-accepted', 'ride-1', '0000');
      const rpcReq = httpTesting.expectOne(validatePinRpcUrl);
      rpcReq.flush(false);

      const isValid = await validatePromise;
      expect(isValid).toBe(false);
      expect(service.driverRequestsByRide()['ride-1'][0].validated_at).toBeNull();
    });

    it('lança SessionExpiredError em HTTP 401 e erro amigável em falha de rede (CA13)', async () => {
      currentUserSignal.set({ ...passengerUser, id: 'driver-1' });

      const promise401 = service.validateBoardingPin('req-accepted', 'ride-1', '4829');
      httpTesting
        .expectOne(validatePinRpcUrl)
        .flush({ message: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' });
      await expect(promise401).rejects.toBeInstanceOf(SessionExpiredError);

      const promiseNet = service.validateBoardingPin('req-accepted', 'ride-1', '4829');
      httpTesting.expectOne(validatePinRpcUrl).error(new ProgressEvent('error'));
      await expect(promiseNet).rejects.toThrow(
        'Não foi possível validar o PIN. Tente novamente.',
      );
    });
  });

  describe('cache offline (CA4)', () => {
    it('deve persistir solicitações de passageiro com PIN no localStorage e fazer fallback quando offline', async () => {
      const loadPromise = service.loadPassengerRequests();
      httpTesting.expectOne((r) => r.url === requestsUrl && r.method === 'GET').flush([
        {
          id: 'req-pin-1',
          ride_id: 'ride-1',
          passenger_id: 'passenger-1',
          status: 'accepted',
          expires_at: '2026-12-10T17:00:00.000Z',
          created_at: '2026-12-05T11:00:00.000Z',
          ride: sampleRide,
          pin: {
            request_id: 'req-pin-1',
            passenger_id: 'passenger-1',
            pin_code: '4829',
            created_at: '2026-12-05T11:05:00.000Z',
          },
        },
      ]);
      await loadPromise;

      const cached = offlineCache.getPassengerRequests('passenger-1');
      expect(cached?.[0].pin_code).toBe('4829');
      expect(cached?.[0].ride?.id).toBe('ride-1');

      isOfflineSignal.set(true);
      const offlineResult = await service.loadPassengerRequests();
      httpTesting.expectNone((r) => r.url === requestsUrl && r.method === 'GET');
      expect(offlineResult[0].pin_code).toBe('4829');
      expect(service.passengerRequests()[0].pin_code).toBe('4829');
    });

    it('deve persistir solicitações do motorista por carona no localStorage e fazer fallback quando offline', async () => {
      currentUserSignal.set({ ...passengerUser, id: 'driver-1' });

      const loadPromise = service.loadDriverRequests(sampleRide);
      httpTesting.expectOne((r) => r.url === requestsUrl && r.method === 'GET').flush([
        {
          id: 'req-drv-1',
          ride_id: 'ride-1',
          passenger_id: 'passenger-1',
          status: 'accepted',
          expires_at: '2026-12-10T17:00:00.000Z',
          created_at: '2026-12-05T11:00:00.000Z',
        },
      ]);
      await loadPromise;

      expect(offlineCache.getDriverRequests('driver-1', 'ride-1')?.[0].id).toBe('req-drv-1');

      isOfflineSignal.set(true);
      const offlineResult = await service.loadDriverRequests(sampleRide);
      httpTesting.expectNone((r) => r.url === requestsUrl && r.method === 'GET');
      expect(offlineResult[0].id).toBe('req-drv-1');
      expect(service.driverRequestsByRide()['ride-1'][0].id).toBe('req-drv-1');
    });
  });
});
