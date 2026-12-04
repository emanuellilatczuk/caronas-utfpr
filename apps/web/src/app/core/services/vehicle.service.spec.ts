import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { Ride } from '../models/ride.model';
import { User } from '../models/user.model';
import { Vehicle } from '../models/vehicle.model';
import { AuthService } from './auth.service';
import { VehicleService } from './vehicle.service';

describe('VehicleService', () => {
  let service: VehicleService;
  let httpTesting: HttpTestingController;
  let currentUserSignal: ReturnType<typeof signal<User | null>>;

  const restUrl = `${environment.supabaseUrl}/rest/v1`;

  const authenticatedUser: User = {
    id: 'user-1',
    name: 'Ana Souza',
    email: 'ana.souza@alunos.utfpr.edu.br',
    gender: 'female',
    created_at: '2026-11-01T12:00:00.000Z',
  };

  const makeVehicle = (overrides: Partial<Vehicle> = {}): Vehicle => ({
    id: 'vehicle-1',
    user_id: 'user-1',
    brand_model: 'Fiat Argo',
    color: 'Prata',
    plate: 'ABC1D23',
    seats: 4,
    created_at: '2026-11-10T12:00:00.000Z',
    ...overrides,
  });

  const makeRide = (overrides: Partial<Ride> = {}): Ride => ({
    id: 'ride-1',
    driver_id: 'user-1',
    vehicle_id: 'vehicle-1',
    origin: 'UTFPR Centro',
    destination: 'Jardim das Flores',
    departure_time: '2026-12-10T12:00:00.000Z',
    total_seats: 4,
    available_seats: 3,
    meeting_point: 'Entrada principal',
    women_only: false,
    status: 'open',
    created_at: '2026-11-20T12:00:00.000Z',
    ...overrides,
  });

  const tick = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

  beforeEach(() => {
    currentUserSignal = signal<User | null>(authenticatedUser);

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: AuthService,
          useValue: {
            currentUser: currentUserSignal.asReadonly(),
          },
        },
      ],
    });

    service = TestBed.inject(VehicleService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  describe('getVehicles', () => {
    it('deve listar veículos filtrados por user_id e marcar caronas ativas (open/in_progress)', async () => {
      expect(service.activeRideVehicleIds()).toEqual(new Set());

      const vehiclesResponse: Vehicle[] = [
        makeVehicle({ id: 'vehicle-1', plate: 'ABC1234' }),
        makeVehicle({ id: 'vehicle-2', plate: 'DEF5G67' }),
        makeVehicle({ id: 'vehicle-3', plate: 'HIJ8901' }),
      ];
      const ridesResponse: Ride[] = [
        makeRide({ id: 'ride-1', vehicle_id: 'vehicle-1', status: 'open' }),
        makeRide({ id: 'ride-2', vehicle_id: 'vehicle-2', status: 'completed' }),
        makeRide({ id: 'ride-3', vehicle_id: 'vehicle-3', status: 'in_progress' }),
      ];

      const promise = service.getVehicles();

      const vehiclesReq = httpTesting.expectOne(
        (req) =>
          req.method === 'GET' &&
          req.url === `${restUrl}/vehicles` &&
          req.params.get('user_id') === 'eq.user-1' &&
          req.params.get('select') === '*',
      );
      const ridesReq = httpTesting.expectOne(
        (req) =>
          req.method === 'GET' &&
          req.url === `${restUrl}/rides` &&
          req.params.get('driver_id') === 'eq.user-1' &&
          req.params.get('select') === '*',
      );

      vehiclesReq.flush(vehiclesResponse);
      ridesReq.flush(ridesResponse);

      const result = await promise;

      expect(result).toEqual([
        { ...vehiclesResponse[0], hasActiveRides: true },
        { ...vehiclesResponse[1], hasActiveRides: false },
        { ...vehiclesResponse[2], hasActiveRides: true },
      ]);
      expect(service.vehicles()).toEqual(result);
      expect(service.hasVehicles()).toBe(true);
      expect(service.activeRideVehicleIds()).toEqual(new Set(['vehicle-1', 'vehicle-3']));
    });

    it('deve falhar quando não há usuário autenticado', async () => {
      currentUserSignal.set(null);

      await expect(service.getVehicles()).rejects.toThrow('Usuário não autenticado');
    });
  });

  describe('createVehicle', () => {
    it('deve criar veículo com placa normalizada quando a placa não está cadastrada', async () => {
      const createdVehicle = makeVehicle({
        id: 'vehicle-new',
        brand_model: 'Toyota Corolla',
        color: 'Branco',
        plate: 'ABC1234',
        seats: 4,
      });

      const promise = service.createVehicle({
        brand_model: 'Toyota Corolla',
        color: 'Branco',
        plate: 'abc-1234',
        seats: 4,
      });

      const checkPlateReq = httpTesting.expectOne(
        (req) =>
          req.method === 'GET' &&
          req.url === `${restUrl}/vehicles` &&
          req.params.get('plate') === 'eq.ABC1234' &&
          req.params.get('select') === '*',
      );
      checkPlateReq.flush([]);

      await tick();

      const createReq = httpTesting.expectOne({
        method: 'POST',
        url: `${restUrl}/vehicles`,
      });
      expect(createReq.request.headers.get('Prefer')).toBe('return=representation');
      expect(createReq.request.body).toEqual(
        expect.objectContaining({
          user_id: 'user-1',
          brand_model: 'Toyota Corolla',
          color: 'Branco',
          plate: 'ABC1234',
          seats: 4,
        }),
      );
      expect(typeof createReq.request.body.created_at).toBe('string');
      createReq.flush([createdVehicle]);

      const result = await promise;
      expect(result).toEqual({ ...createdVehicle, hasActiveRides: false });
      expect(service.vehicles()).toEqual([result]);
    });

    it('deve bloquear criação quando a placa normalizada já existe na coleção vehicles', async () => {
      const promise = service.createVehicle({
        brand_model: 'Honda Civic',
        color: 'Preto',
        plate: 'abc 1d23',
        seats: 4,
      });

      const checkPlateReq = httpTesting.expectOne(
        (req) =>
          req.method === 'GET' &&
          req.url === `${restUrl}/vehicles` &&
          req.params.get('plate') === 'eq.ABC1D23' &&
          req.params.get('select') === '*',
      );
      checkPlateReq.flush([makeVehicle({ id: 'other-vehicle', user_id: 'user-2', plate: 'ABC1D23' })]);

      await expect(promise).rejects.toThrow('Esta placa já está cadastrada');
    });

    it('deve propagar erro HTTP ao falhar na criação', async () => {
      const promise = service.createVehicle({
        brand_model: 'Volkswagen Polo',
        color: 'Azul',
        plate: 'XYZ9K88',
        seats: 4,
      });

      const checkPlateReq = httpTesting.expectOne(
        (req) =>
          req.method === 'GET' &&
          req.url === `${restUrl}/vehicles` &&
          req.params.get('plate') === 'eq.XYZ9K88' &&
          req.params.get('select') === '*',
      );
      checkPlateReq.flush([]);

      await tick();

      const createReq = httpTesting.expectOne({
        method: 'POST',
        url: `${restUrl}/vehicles`,
      });
      createReq.flush('Erro interno', { status: 500, statusText: 'Internal Server Error' });

      await expect(promise).rejects.toThrow();
    });
  });

  describe('updateVehicle', () => {
    it('deve atualizar veículo com placa normalizada quando não há caronas ativas nem placa duplicada', async () => {
      const updatedVehicle = makeVehicle({
        id: 'vehicle-1',
        brand_model: 'Fiat Cronos',
        color: 'Cinza',
        plate: 'XYZ9876',
        seats: 5,
      });

      const promise = service.updateVehicle('vehicle-1', {
        brand_model: 'Fiat Cronos',
        color: 'Cinza',
        plate: 'xyz-9876',
        seats: 5,
      });

      const ridesReq = httpTesting.expectOne(
        (req) =>
          req.method === 'GET' &&
          req.url === `${restUrl}/rides` &&
          req.params.get('vehicle_id') === 'eq.vehicle-1' &&
          req.params.get('select') === '*',
      );
      ridesReq.flush([
        makeRide({ id: 'ride-done', vehicle_id: 'vehicle-1', status: 'completed' }),
        makeRide({ id: 'ride-cancel', vehicle_id: 'vehicle-1', status: 'cancelled' }),
      ]);

      await tick();

      const checkPlateReq = httpTesting.expectOne(
        (req) =>
          req.method === 'GET' &&
          req.url === `${restUrl}/vehicles` &&
          req.params.get('plate') === 'eq.XYZ9876' &&
          req.params.get('select') === '*',
      );
      checkPlateReq.flush([makeVehicle({ id: 'vehicle-1', plate: 'XYZ9876' })]);

      await tick();

      const patchReq = httpTesting.expectOne(
        (req) =>
          req.method === 'PATCH' &&
          req.url === `${restUrl}/vehicles` &&
          req.params.get('id') === 'eq.vehicle-1',
      );
      expect(patchReq.request.headers.get('Prefer')).toBe('return=representation');
      expect(patchReq.request.body).toEqual({
        brand_model: 'Fiat Cronos',
        color: 'Cinza',
        plate: 'XYZ9876',
        seats: 5,
      });
      patchReq.flush([updatedVehicle]);

      const result = await promise;
      expect(result).toEqual({ ...updatedVehicle, hasActiveRides: false });
    });

    it('deve bloquear edição quando a nova placa normalizada pertence a outro veículo', async () => {
      const promise = service.updateVehicle('vehicle-1', { plate: 'DUP1A23' });

      const ridesReq = httpTesting.expectOne(
        (req) =>
          req.method === 'GET' &&
          req.url === `${restUrl}/rides` &&
          req.params.get('vehicle_id') === 'eq.vehicle-1' &&
          req.params.get('select') === '*',
      );
      ridesReq.flush([]);

      await tick();

      const checkPlateReq = httpTesting.expectOne(
        (req) =>
          req.method === 'GET' &&
          req.url === `${restUrl}/vehicles` &&
          req.params.get('plate') === 'eq.DUP1A23' &&
          req.params.get('select') === '*',
      );
      checkPlateReq.flush([makeVehicle({ id: 'vehicle-2', plate: 'DUP1A23' })]);

      await expect(promise).rejects.toThrow('Esta placa já está cadastrada');
    });

    it('deve bloquear edição quando há carona com status open vinculada', async () => {
      const promise = service.updateVehicle('vehicle-1', { color: 'Azul' });

      const ridesReq = httpTesting.expectOne(
        (req) =>
          req.method === 'GET' &&
          req.url === `${restUrl}/rides` &&
          req.params.get('vehicle_id') === 'eq.vehicle-1' &&
          req.params.get('select') === '*',
      );
      ridesReq.flush([makeRide({ vehicle_id: 'vehicle-1', status: 'open' })]);

      await expect(promise).rejects.toThrow(
        'Não é possível alterar ou remover este veículo pois ele possui caronas agendadas. Cancele as caronas vinculadas antes de prosseguir',
      );
    });

    it('deve bloquear edição quando há carona com status in_progress vinculada', async () => {
      const promise = service.updateVehicle('vehicle-1', { seats: 3 });

      const ridesReq = httpTesting.expectOne(
        (req) =>
          req.method === 'GET' &&
          req.url === `${restUrl}/rides` &&
          req.params.get('vehicle_id') === 'eq.vehicle-1' &&
          req.params.get('select') === '*',
      );
      ridesReq.flush([makeRide({ vehicle_id: 'vehicle-1', status: 'in_progress' })]);

      await expect(promise).rejects.toThrow(
        'Não é possível alterar ou remover este veículo pois ele possui caronas agendadas. Cancele as caronas vinculadas antes de prosseguir',
      );
    });
  });

  describe('deleteVehicle', () => {
    it('deve excluir veículo quando não há caronas ativas (apenas completed/cancelled)', async () => {
      const promise = service.deleteVehicle('vehicle-1');

      const ridesReq = httpTesting.expectOne(
        (req) =>
          req.method === 'GET' &&
          req.url === `${restUrl}/rides` &&
          req.params.get('vehicle_id') === 'eq.vehicle-1' &&
          req.params.get('select') === '*',
      );
      ridesReq.flush([
        makeRide({ id: 'ride-1', vehicle_id: 'vehicle-1', status: 'completed' }),
        makeRide({ id: 'ride-2', vehicle_id: 'vehicle-1', status: 'cancelled' }),
      ]);

      await tick();

      const deleteReq = httpTesting.expectOne(
        (req) =>
          req.method === 'DELETE' &&
          req.url === `${restUrl}/vehicles` &&
          req.params.get('id') === 'eq.vehicle-1',
      );
      deleteReq.flush(null);

      await expect(promise).resolves.toBeUndefined();
    });

    it('deve bloquear exclusão quando há carona open ou in_progress vinculada', async () => {
      const promise = service.deleteVehicle('vehicle-1');

      const ridesReq = httpTesting.expectOne(
        (req) =>
          req.method === 'GET' &&
          req.url === `${restUrl}/rides` &&
          req.params.get('vehicle_id') === 'eq.vehicle-1' &&
          req.params.get('select') === '*',
      );
      ridesReq.flush([makeRide({ vehicle_id: 'vehicle-1', status: 'open' })]);

      await expect(promise).rejects.toThrow(
        'Não é possível alterar ou remover este veículo pois ele possui caronas agendadas. Cancele as caronas vinculadas antes de prosseguir',
      );
    });

    it('deve propagar erro HTTP ao falhar na exclusão', async () => {
      const promise = service.deleteVehicle('vehicle-1');

      const ridesReq = httpTesting.expectOne(
        (req) =>
          req.method === 'GET' &&
          req.url === `${restUrl}/rides` &&
          req.params.get('vehicle_id') === 'eq.vehicle-1' &&
          req.params.get('select') === '*',
      );
      ridesReq.flush([]);

      await tick();

      const deleteReq = httpTesting.expectOne(
        (req) =>
          req.method === 'DELETE' &&
          req.url === `${restUrl}/vehicles` &&
          req.params.get('id') === 'eq.vehicle-1',
      );
      deleteReq.flush('Erro de servidor', { status: 500, statusText: 'Internal Server Error' });

      await expect(promise).rejects.toThrow();
    });
  });
});
