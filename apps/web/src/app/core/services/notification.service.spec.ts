import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { Ride } from '../models/ride.model';
import { NotificationService } from './notification.service';

describe('NotificationService', () => {
  let service: NotificationService;
  let httpTesting: HttpTestingController;

  const notificationsUrl = `${environment.supabaseUrl}/rest/v1/notifications`;

  const sampleRide: Ride = {
    id: 'ride-1',
    driver_id: 'driver-1',
    vehicle_id: 'veh-1',
    origin: 'UTFPR Campus',
    destination: 'Terminal Central',
    departure_time: '2099-05-10T12:00:00.000Z',
    total_seats: 4,
    available_seats: 2,
    meeting_point: 'Portaria Principal',
    women_only: false,
    status: 'cancelled',
    created_at: '2026-01-01T00:00:00.000Z',
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [NotificationService, provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(NotificationService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTesting.verify());

  it('cria uma notificação ride_cancelled em /rest/v1/notifications para cada passageiro afetado (CA7, RN09)', async () => {
    const notifyPromise = service.notifyRideCancelled(sampleRide, ['passenger-1', 'passenger-2']);

    const requests = httpTesting.match(notificationsUrl);
    expect(requests.length).toBe(2);

    requests.forEach((req, index) => {
      expect(req.request.method).toBe('POST');
      expect(req.request.headers.get('Prefer')).toBe('return=representation');
      const body = req.request.body as Record<string, unknown>;
      expect(body).toMatchObject({
        user_id: index === 0 ? 'passenger-1' : 'passenger-2',
        ride_id: 'ride-1',
        type: 'ride_cancelled',
        read_at: null,
      });
      expect(typeof body['message']).toBe('string');
      expect((body['message'] as string).length).toBeGreaterThan(0);
      expect(typeof body['created_at']).toBe('string');

      req.flush([
        {
          id: `notif-${index + 1}`,
          ...body,
        },
      ]);
    });

    const result = await notifyPromise;
    expect(result.length).toBe(2);
  });

  it('não faz nenhuma requisição quando não há passageiros afetados', async () => {
    const result = await service.notifyRideCancelled(sampleRide, []);
    expect(result).toEqual([]);
    httpTesting.expectNone(notificationsUrl);
  });

  it('cria notificação request_received para o motorista da carona (CA1)', async () => {
    const promise = service.notifyRequestReceived(sampleRide, 'Maria Silva');

    const req = httpTesting.expectOne(notificationsUrl);
    expect(req.request.method).toBe('POST');
    expect(req.request.headers.get('Prefer')).toBe('return=representation');
    const body = req.request.body as Record<string, unknown>;
    expect(body).toMatchObject({
      user_id: 'driver-1',
      ride_id: 'ride-1',
      type: 'request_received',
      read_at: null,
    });
    expect(body['message']).toContain('Maria Silva');
    expect(typeof body['created_at']).toBe('string');

    req.flush([{ id: 'notif-1', ...body }]);
    const result = await promise;
    expect(result.id).toBe('notif-1');
    expect(result.type).toBe('request_received');
  });

  it('cria notificação request_expired para o passageiro (CA11)', async () => {
    const promise = service.notifyRequestExpired(sampleRide, 'passenger-1');

    const req = httpTesting.expectOne(notificationsUrl);
    expect(req.request.method).toBe('POST');
    expect(req.request.headers.get('Prefer')).toBe('return=representation');
    const body = req.request.body as Record<string, unknown>;
    expect(body).toMatchObject({
      user_id: 'passenger-1',
      ride_id: 'ride-1',
      type: 'request_expired',
      read_at: null,
    });
    expect(typeof body['message']).toBe('string');
    expect((body['message'] as string).length).toBeGreaterThan(0);

    req.flush([{ id: 'notif-2', ...body }]);
    const result = await promise;
    expect(result.type).toBe('request_expired');
  });

  it('cria notificação request_rejected para o passageiro (CA4)', async () => {
    const promise = service.notifyRequestRejected(sampleRide, 'passenger-1');

    const req = httpTesting.expectOne(notificationsUrl);
    expect(req.request.method).toBe('POST');
    const body = req.request.body as Record<string, unknown>;
    expect(body).toMatchObject({
      user_id: 'passenger-1',
      ride_id: 'ride-1',
      type: 'request_rejected',
      read_at: null,
    });

    req.flush([{ id: 'notif-3', ...body }]);
    const result = await promise;
    expect(result.type).toBe('request_rejected');
  });

  it('cria notificação booking_cancelled para o motorista (CA10)', async () => {
    const promise = service.notifyBookingCancelled(sampleRide, 'João Pedro');

    const req = httpTesting.expectOne(notificationsUrl);
    expect(req.request.method).toBe('POST');
    const body = req.request.body as Record<string, unknown>;
    expect(body).toMatchObject({
      user_id: 'driver-1',
      ride_id: 'ride-1',
      type: 'booking_cancelled',
      read_at: null,
    });
    expect(body['message']).toContain('João Pedro');

    req.flush([{ id: 'notif-4', ...body }]);
    const result = await promise;
    expect(result.type).toBe('booking_cancelled');
  });
});
