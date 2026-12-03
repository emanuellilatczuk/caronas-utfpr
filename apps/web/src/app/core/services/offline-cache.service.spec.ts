import { TestBed } from '@angular/core/testing';
import { DriverRideRequest, PassengerRideRequest } from '../models/ride-request.model';
import { Ride } from '../models/ride.model';
import { OfflineCacheService } from './offline-cache.service';

describe('OfflineCacheService', () => {
  let service: OfflineCacheService;

  const sampleRide: Ride = {
    id: 'ride-1',
    driver_id: 'user-1',
    vehicle_id: 'veh-1',
    origin: 'UTFPR Campus',
    destination: 'Centro',
    departure_time: '2026-12-10T18:00:00.000Z',
    total_seats: 3,
    available_seats: 2,
    meeting_point: 'Portaria',
    women_only: false,
    status: 'open',
    created_at: '2026-12-01T10:00:00.000Z',
  };

  const samplePassengerRequest: PassengerRideRequest = {
    id: 'req-1',
    ride_id: 'ride-1',
    passenger_id: 'user-1',
    status: 'accepted',
    expires_at: '2026-12-10T17:00:00.000Z',
    created_at: '2026-12-05T10:00:00.000Z',
    pin_code: '4829',
    ride: sampleRide,
  };

  const sampleDriverRequest: DriverRideRequest = {
    id: 'req-2',
    ride_id: 'ride-1',
    passenger_id: 'user-2',
    status: 'pending',
    expires_at: '2026-12-10T17:00:00.000Z',
    created_at: '2026-12-05T10:30:00.000Z',
    passenger: {
      id: 'user-2',
      name: 'Carlos',
      gender: 'male',
    },
  };

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    service = TestBed.inject(OfflineCacheService);
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('deve persistir e recuperar caronas do motorista escopadas por userId (CA4)', () => {
    service.saveMyRides('user-1', [sampleRide]);

    expect(service.getMyRides('user-1')).toEqual([sampleRide]);
    expect(service.getMyRides('user-2')).toBeNull();
  });

  it('deve persistir e recuperar detalhe da carona escopado por userId e rideId (CA4)', () => {
    service.saveRideDetail('user-1', sampleRide);

    expect(service.getRideDetail('user-1', 'ride-1')).toEqual(sampleRide);
    expect(service.getRideDetail('user-2', 'ride-1')).toBeNull();
  });

  it('deve persistir e recuperar solicitações de passageiro com PIN escopadas por userId (CA4)', () => {
    service.savePassengerRequests('user-1', [samplePassengerRequest]);

    const cached = service.getPassengerRequests('user-1');
    expect(cached).toEqual([samplePassengerRequest]);
    expect(cached?.[0].pin_code).toBe('4829');
    expect(service.getPassengerRequests('user-2')).toBeNull();
  });

  it('deve persistir e recuperar solicitações do motorista por carona escopadas por userId (CA4)', () => {
    service.saveDriverRequests('user-1', 'ride-1', [sampleDriverRequest]);

    expect(service.getDriverRequests('user-1', 'ride-1')).toEqual([sampleDriverRequest]);
    expect(service.getDriverRequests('user-2', 'ride-1')).toBeNull();
  });

  it('deve limpar todas as chaves de cache offline no clearAll sem remover chaves de terceiros (CA6)', () => {
    localStorage.setItem('unrelated_key', 'keep-me');
    service.saveMyRides('user-1', [sampleRide]);
    service.saveRideDetail('user-1', sampleRide);
    service.savePassengerRequests('user-1', [samplePassengerRequest]);
    service.saveDriverRequests('user-1', 'ride-1', [sampleDriverRequest]);

    service.clearAll();

    expect(service.getMyRides('user-1')).toBeNull();
    expect(service.getRideDetail('user-1', 'ride-1')).toBeNull();
    expect(service.getPassengerRequests('user-1')).toBeNull();
    expect(service.getDriverRequests('user-1', 'ride-1')).toBeNull();
    expect(localStorage.getItem('unrelated_key')).toBe('keep-me');
  });

  it('deve retornar null se o JSON armazenado estiver corrompido', () => {
    service.saveMyRides('user-1', [sampleRide]);
    const cacheKey = Object.keys(localStorage).find((key) => key.includes('user-1'));
    expect(cacheKey).toBeDefined();
    localStorage.setItem(cacheKey!, '{invalid-json');

    expect(service.getMyRides('user-1')).toBeNull();
  });
});
