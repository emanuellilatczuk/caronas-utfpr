import { Location } from '@angular/common';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../../../../app.routes';
import { Ride } from '../../../../core/models/ride.model';
import { User } from '../../../../core/models/user.model';
import { AuthService } from '../../../../core/services/auth.service';
import { NetworkStatusService } from '../../../../core/services/network-status.service';
import { RideRequestService } from '../../../../core/services/ride-request.service';
import { RideService, SessionExpiredError } from '../../../../core/services/ride.service';
import { PassengerRideRequest } from '../../../../core/models/ride-request.model';
import { RideDetailResolution } from '../../resolvers/ride-detail.resolver';
import { RideDetailComponent } from './ride-detail.component';

describe('RideDetailComponent', () => {
  const createRide = (overrides: Partial<Ride> = {}): Ride => ({
    id: 'ride-123',
    driver_id: 'driver-1',
    vehicle_id: 'vehicle-1',
    origin: 'UTFPR Campus Curitiba',
    destination: 'Terminal Guadalupe',
    departure_time: '2026-12-10T18:30:00',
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
      avatar_url: 'https://example.test/ana.jpg',
      average_rating: 4.9,
    },
    vehicle: {
      id: 'vehicle-1',
      brand_model: 'Fiat Argo',
      color: 'Prata',
    },
    ...overrides,
  });

  describe('renderização unitária', () => {
    let getRideByIdSpy: ReturnType<typeof vi.fn<(id: string) => Promise<Ride | null>>>;
    let locationBackSpy: ReturnType<typeof vi.fn<() => void>>;
    let routerNavigateByUrlSpy: ReturnType<typeof vi.fn<(url: string) => Promise<boolean>>>;
    let routerNavigateSpy: ReturnType<typeof vi.fn>;
    let currentUserSignal: ReturnType<typeof signal<User | null>>;
    let passengerRequestsSignal: ReturnType<typeof signal<PassengerRideRequest[]>>;
    let isOfflineSignal: ReturnType<typeof signal<boolean>>;
    let loadPassengerRequestsSpy: ReturnType<typeof vi.fn<() => Promise<PassengerRideRequest[]>>>;
    let createRequestSpy: ReturnType<typeof vi.fn<(ride: Ride) => Promise<unknown>>>;

    beforeEach(async () => {
      getRideByIdSpy = vi.fn<(id: string) => Promise<Ride | null>>();
      locationBackSpy = vi.fn<() => void>();
      currentUserSignal = signal<User | null>({
        id: 'user-1',
        name: 'Carlos',
        email: 'carlos@utfpr.edu.br',
        gender: 'male',
        created_at: '2026-01-01T00:00:00Z',
      });
      passengerRequestsSignal = signal<PassengerRideRequest[]>([]);
      isOfflineSignal = signal(false);
      loadPassengerRequestsSpy = vi.fn<() => Promise<PassengerRideRequest[]>>().mockResolvedValue([]);
      createRequestSpy = vi.fn<(ride: Ride) => Promise<unknown>>();

      await TestBed.configureTestingModule({
        imports: [RideDetailComponent],
        providers: [
          provideRouter([]),
          {
            provide: RideService,
            useValue: {
              getRideById: getRideByIdSpy,
            },
          },
          {
            provide: RideRequestService,
            useValue: {
              passengerRequests: passengerRequestsSignal.asReadonly(),
              loadPassengerRequests: loadPassengerRequestsSpy,
              createRequest: createRequestSpy,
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
              isNetworkFailure: (error: unknown) =>
                NetworkStatusService.prototype.isNetworkFailure.call(
                  { isOffline: isOfflineSignal.asReadonly() },
                  error,
                ),
            },
          },
          {
            provide: Location,
            useValue: {
              back: locationBackSpy,
            },
          },
        ],
      }).compileComponents();

      const router = TestBed.inject(Router);
      routerNavigateByUrlSpy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
      routerNavigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    });

    it('deve exibir todos os detalhes da carona, veículo sem placa, motorista sem contato e botão Voltar (CA1)', () => {
      const fixture = TestBed.createComponent(RideDetailComponent);
      const ride = createRide({ women_only: true });
      const resolution: RideDetailResolution = { status: 'loaded', ride };
      fixture.componentRef.setInput('resolution', resolution);
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      const text = compiled.textContent ?? '';

      expect(text).toContain('UTFPR Campus Curitiba');
      expect(text).toContain('Terminal Guadalupe');
      expect(text).toContain('10/12/2026');
      expect(text).toContain('18:30');
      expect(text).toContain('2');
      expect(text).toContain('3');
      expect(text).toContain('Aberta');
      expect(text).toContain('Elas por Elas');
      expect(text).toContain('Fiat Argo');
      expect(text).toContain('Prata');
      expect(text).toContain('Ana Silva');
      expect(text).toContain('4.9');

      const avatarImg = compiled.querySelector('img[data-testid="driver-avatar"]') as HTMLImageElement | null;
      expect(avatarImg).toBeTruthy();
      expect(avatarImg?.src).toContain('https://example.test/ana.jpg');

      expect(text.toLowerCase()).not.toContain('placa');
      expect(text.toLowerCase()).not.toContain('telefone');
      expect(text.toLowerCase()).not.toContain('whatsapp');

      const backButton = compiled.querySelector('[data-testid="back-btn"]') as HTMLButtonElement | null;
      expect(backButton).toBeTruthy();
      expect(backButton?.textContent).toContain('Voltar');
      backButton?.click();
      expect(locationBackSpy).toHaveBeenCalledTimes(1);
    });

    it('não deve exibir o selo Elas por Elas quando women_only for false (CA1)', () => {
      const fixture = TestBed.createComponent(RideDetailComponent);
      fixture.componentRef.setInput('resolution', {
        status: 'loaded',
        ride: createRide({ women_only: false }),
      });
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.textContent).not.toContain('Elas por Elas');
    });

    it('deve exibir estado de erro amigável com botões Tentar novamente e Voltar quando status for error (CA6)', () => {
      const fixture = TestBed.createComponent(RideDetailComponent);
      fixture.componentRef.setInput('resolution', {
        status: 'error',
        rideId: 'ride-123',
      });
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      const errorState = compiled.querySelector('[data-testid="ride-error-state"]');
      expect(errorState).toBeTruthy();
      expect(errorState?.textContent).toContain('Não foi possível carregar os detalhes da carona');

      const retryButton = compiled.querySelector('[data-testid="retry-btn"]') as HTMLButtonElement | null;
      const backButton = compiled.querySelector('[data-testid="back-btn"]') as HTMLButtonElement | null;
      expect(retryButton).toBeTruthy();
      expect(retryButton?.textContent).toContain('Tentar novamente');
      expect(backButton).toBeTruthy();
      expect(backButton?.textContent).toContain('Voltar');

      backButton?.click();
      expect(locationBackSpy).toHaveBeenCalledTimes(1);
    });

    it('deve recarregar a carona via RideService.getRideById ao clicar em Tentar novamente (CA6)', async () => {
      const ride = createRide();
      getRideByIdSpy.mockResolvedValue(ride);

      const fixture = TestBed.createComponent(RideDetailComponent);
      fixture.componentRef.setInput('resolution', {
        status: 'error',
        rideId: 'ride-123',
      });
      fixture.detectChanges();

      const retryButton = fixture.nativeElement.querySelector('[data-testid="retry-btn"]') as HTMLButtonElement;
      retryButton.click();
      await fixture.whenStable();
      fixture.detectChanges();

      expect(getRideByIdSpy).toHaveBeenCalledWith('ride-123');
      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelector('[data-testid="ride-error-state"]')).toBeNull();
      expect(compiled.textContent).toContain('UTFPR Campus Curitiba');
      expect(compiled.textContent).toContain('Terminal Guadalupe');
    });

    it('deve manter o estado de erro quando Tentar novamente falhar novamente (CA6)', async () => {
      getRideByIdSpy.mockRejectedValue(new Error('HTTP 500'));

      const fixture = TestBed.createComponent(RideDetailComponent);
      fixture.componentRef.setInput('resolution', {
        status: 'error',
        rideId: 'ride-123',
      });
      fixture.detectChanges();

      const retryButton = fixture.nativeElement.querySelector('[data-testid="retry-btn"]') as HTMLButtonElement;
      retryButton.click();
      await fixture.whenStable();
      fixture.detectChanges();

      expect(getRideByIdSpy).toHaveBeenCalledWith('ride-123');
      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelector('[data-testid="ride-error-state"]')).toBeTruthy();
    });

    it('deve redirecionar para /login quando Tentar novamente falhar com SessionExpiredError (CA7)', async () => {
      getRideByIdSpy.mockRejectedValue(new SessionExpiredError());

      const fixture = TestBed.createComponent(RideDetailComponent);
      fixture.componentRef.setInput('resolution', {
        status: 'error',
        rideId: 'ride-123',
      });
      fixture.detectChanges();

      const retryButton = fixture.nativeElement.querySelector('[data-testid="retry-btn"]') as HTMLButtonElement;
      retryButton.click();
      await fixture.whenStable();

      expect(routerNavigateByUrlSpy).toHaveBeenCalledWith('/login');
    });

    it('deve manter estado de erro quando Tentar novamente ocorre offline e carona não está em cache (CA4)', async () => {
      isOfflineSignal.set(true);
      getRideByIdSpy.mockResolvedValue(null);

      const fixture = TestBed.createComponent(RideDetailComponent);
      fixture.componentRef.setInput('resolution', {
        status: 'error',
        rideId: 'ride-123',
      });
      fixture.detectChanges();

      const retryButton = fixture.nativeElement.querySelector('[data-testid="retry-btn"]') as HTMLButtonElement;
      retryButton.click();
      await fixture.whenStable();
      fixture.detectChanges();

      expect(routerNavigateByUrlSpy).not.toHaveBeenCalledWith('/not-found');
      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelector('[data-testid="ride-error-state"]')).toBeTruthy();
    });

    it('deve manter os detalhes da carona e a reserva confirmada visíveis quando a rede cai (CA1, CA4)', () => {
      passengerRequestsSignal.set([
        {
          id: 'req-1',
          ride_id: 'ride-123',
          passenger_id: 'user-1',
          status: 'accepted',
          pin_code: '4829',
          expires_at: '2026-12-10T16:00:00Z',
          created_at: '2026-12-01T10:00:00Z',
        },
      ]);

      const fixture = TestBed.createComponent(RideDetailComponent);
      fixture.componentRef.setInput('resolution', {
        status: 'loaded',
        ride: createRide(),
      });
      fixture.detectChanges();

      isOfflineSignal.set(true);
      window.dispatchEvent(new Event('offline'));
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.textContent).toContain('UTFPR Campus Curitiba');
      expect(compiled.textContent).toContain('Terminal Guadalupe');
      expect(
        compiled.querySelector('[data-testid="active-request-badge"]')?.textContent?.trim(),
      ).toBe('Reserva Confirmada');
    });

    it('deve redirecionar para /not-found quando Tentar novamente encontrar carona restrita por RN08', async () => {
      getRideByIdSpy.mockResolvedValue(createRide({ women_only: true }));

      const fixture = TestBed.createComponent(RideDetailComponent);
      fixture.componentRef.setInput('resolution', {
        status: 'error',
        rideId: 'ride-123',
      });
      fixture.detectChanges();

      const retryButton = fixture.nativeElement.querySelector('[data-testid="retry-btn"]') as HTMLButtonElement;
      retryButton.click();
      await fixture.whenStable();

      expect(routerNavigateByUrlSpy).toHaveBeenCalledWith('/not-found');
    });

    it('deve resetar o estado quando o input resolution mudar após um retry (linkedSignal)', async () => {
      const firstRide = createRide({ id: 'ride-123', origin: 'Campus Curitiba' });
      const secondRide = createRide({ id: 'ride-456', origin: 'Campus Cornélio Procópio' });
      getRideByIdSpy.mockResolvedValue(firstRide);

      const fixture = TestBed.createComponent(RideDetailComponent);
      fixture.componentRef.setInput('resolution', {
        status: 'error',
        rideId: 'ride-123',
      });
      fixture.detectChanges();

      const retryButton = fixture.nativeElement.querySelector('[data-testid="retry-btn"]') as HTMLButtonElement;
      retryButton.click();
      await fixture.whenStable();
      fixture.detectChanges();

      expect((fixture.nativeElement as HTMLElement).textContent).toContain('Campus Curitiba');

      fixture.componentRef.setInput('resolution', {
        status: 'loaded',
        ride: secondRide,
      });
      fixture.detectChanges();

      expect((fixture.nativeElement as HTMLElement).textContent).toContain('Campus Cornélio Procópio');
      expect((fixture.nativeElement as HTMLElement).textContent).not.toContain('Campus Curitiba');
    });

    it('deve exibir botão Pedir Carona apenas para carona open com vagas, usuário não motorista e sem solicitação ativa (CA1)', () => {
      const fixture = TestBed.createComponent(RideDetailComponent);
      fixture.componentRef.setInput('resolution', {
        status: 'loaded',
        ride: createRide({ status: 'open', available_seats: 2, driver_id: 'driver-1' }),
      });
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      const requestBtn = compiled.querySelector('[data-testid="request-ride-btn"]') as HTMLButtonElement | null;
      expect(requestBtn).toBeTruthy();
      expect(requestBtn?.textContent).toContain('Pedir Carona');
      expect(loadPassengerRequestsSpy).toHaveBeenCalledTimes(1);
    });

    it('deve ocultar botão Pedir Carona quando o usuário for o motorista da carona (CA1)', () => {
      const fixture = TestBed.createComponent(RideDetailComponent);
      fixture.componentRef.setInput('resolution', {
        status: 'loaded',
        ride: createRide({ driver_id: 'user-1', status: 'open', available_seats: 2 }),
      });
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelector('[data-testid="request-ride-btn"]')).toBeNull();
      expect(compiled.querySelector('[data-testid="active-request-badge"]')).toBeNull();
    });

    it('deve ocultar botão Pedir Carona quando carona não estiver open ou não tiver vagas (CA1)', () => {
      const fixture = TestBed.createComponent(RideDetailComponent);
      fixture.componentRef.setInput('resolution', {
        status: 'loaded',
        ride: createRide({ status: 'open', available_seats: 0 }),
      });
      fixture.detectChanges();
      expect((fixture.nativeElement as HTMLElement).querySelector('[data-testid="request-ride-btn"]')).toBeNull();

      fixture.componentRef.setInput('resolution', {
        status: 'loaded',
        ride: createRide({ status: 'in_progress', available_seats: 2 }),
      });
      fixture.detectChanges();
      expect((fixture.nativeElement as HTMLElement).querySelector('[data-testid="request-ride-btn"]')).toBeNull();
    });

    it('deve ocultar Pedir Carona e exibir badge Solicitação Pendente com link para /rides?tab=passenger quando houver solicitação pending (CA1)', () => {
      const ride = createRide();
      passengerRequestsSignal.set([
        {
          id: 'req-1',
          ride_id: ride.id,
          passenger_id: 'user-1',
          status: 'pending',
          expires_at: '2026-12-10T12:00:00Z',
          created_at: '2026-12-03T10:00:00Z',
          ride,
        },
      ]);

      const fixture = TestBed.createComponent(RideDetailComponent);
      fixture.componentRef.setInput('resolution', { status: 'loaded', ride });
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelector('[data-testid="request-ride-btn"]')).toBeNull();

      const badge = compiled.querySelector('[data-testid="active-request-badge"]');
      expect(badge).toBeTruthy();
      expect(badge?.textContent).toContain('Solicitação Pendente');

      const link = compiled.querySelector('[data-testid="track-request-link"]') as HTMLAnchorElement | null;
      expect(link).toBeTruthy();
      expect(link?.getAttribute('href')).toBe('/rides?tab=passenger');
    });

    it('deve ocultar Pedir Carona e exibir badge Reserva Confirmada com link para /rides?tab=passenger quando houver solicitação accepted (CA1)', () => {
      const ride = createRide();
      passengerRequestsSignal.set([
        {
          id: 'req-2',
          ride_id: ride.id,
          passenger_id: 'user-1',
          status: 'accepted',
          expires_at: '2026-12-10T12:00:00Z',
          created_at: '2026-12-03T10:00:00Z',
          ride,
        },
      ]);

      const fixture = TestBed.createComponent(RideDetailComponent);
      fixture.componentRef.setInput('resolution', { status: 'loaded', ride });
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelector('[data-testid="request-ride-btn"]')).toBeNull();

      const badge = compiled.querySelector('[data-testid="active-request-badge"]');
      expect(badge).toBeTruthy();
      expect(badge?.textContent).toContain('Reserva Confirmada');

      const link = compiled.querySelector('[data-testid="track-request-link"]') as HTMLAnchorElement | null;
      expect(link).toBeTruthy();
      expect(link?.getAttribute('href')).toBe('/rides?tab=passenger');
    });

    it('deve solicitar carona, bloquear duplo clique durante o envio e redirecionar para /rides?tab=passenger (CA1, CA13)', async () => {
      const ride = createRide();
      let resolveRequest!: () => void;
      createRequestSpy.mockImplementation(
        () =>
          new Promise<void>((resolve) => {
            resolveRequest = resolve;
          }),
      );

      const fixture = TestBed.createComponent(RideDetailComponent);
      fixture.componentRef.setInput('resolution', { status: 'loaded', ride });
      fixture.detectChanges();

      const requestBtn = fixture.nativeElement.querySelector('[data-testid="request-ride-btn"]') as HTMLButtonElement;
      requestBtn.click();
      fixture.detectChanges();

      expect(requestBtn.disabled).toBe(true);
      requestBtn.click();
      expect(createRequestSpy).toHaveBeenCalledTimes(1);
      expect(createRequestSpy).toHaveBeenCalledWith(ride);

      resolveRequest();
      await fixture.whenStable();
      fixture.detectChanges();

      expect(routerNavigateSpy).toHaveBeenCalledWith(['/rides'], {
        queryParams: { tab: 'passenger' },
      });
    });

    it('deve exibir mensagem de vaga esgotada e recarregar os dados da carona quando ocorrer concorrência na última vaga (CA12)', async () => {
      const ride = createRide({ available_seats: 1 });
      const updatedRide = createRide({ available_seats: 0 });
      createRequestSpy.mockRejectedValue(new Error('Esta carona não possui mais vagas disponíveis'));
      getRideByIdSpy.mockResolvedValue(updatedRide);

      const fixture = TestBed.createComponent(RideDetailComponent);
      fixture.componentRef.setInput('resolution', { status: 'loaded', ride });
      fixture.detectChanges();

      const requestBtn = fixture.nativeElement.querySelector('[data-testid="request-ride-btn"]') as HTMLButtonElement;
      requestBtn.click();
      await fixture.whenStable();
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      expect(routerNavigateSpy).not.toHaveBeenCalled();
      expect(getRideByIdSpy).toHaveBeenCalledWith(ride.id);
      expect(compiled.querySelector('[data-testid="request-error"]')?.textContent).toContain(
        'Esta carona não possui mais vagas disponíveis',
      );
      expect(compiled.querySelector('[data-testid="ride-seats"]')?.textContent).toContain('0/3');
      expect(compiled.querySelector('[data-testid="request-ride-btn"]')).toBeNull();
    });

    it('deve preservar estado anterior e exibir erro claro em falha de rede ao solicitar carona (CA13)', async () => {
      const ride = createRide();
      createRequestSpy.mockRejectedValue(new Error('Não foi possível solicitar a carona. Tente novamente.'));

      const fixture = TestBed.createComponent(RideDetailComponent);
      fixture.componentRef.setInput('resolution', { status: 'loaded', ride });
      fixture.detectChanges();

      const requestBtn = fixture.nativeElement.querySelector('[data-testid="request-ride-btn"]') as HTMLButtonElement;
      requestBtn.click();
      await fixture.whenStable();
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      expect(routerNavigateSpy).not.toHaveBeenCalled();
      expect(compiled.querySelector('[data-testid="request-error"]')?.textContent).toContain(
        'Não foi possível solicitar a carona. Tente novamente.',
      );
      expect(requestBtn.disabled).toBe(false);
    });

    it('deve redirecionar para /login quando ocorrer SessionExpiredError ao solicitar carona (CA13)', async () => {
      const ride = createRide();
      createRequestSpy.mockRejectedValue(new SessionExpiredError());

      const fixture = TestBed.createComponent(RideDetailComponent);
      fixture.componentRef.setInput('resolution', { status: 'loaded', ride });
      fixture.detectChanges();

      const requestBtn = fixture.nativeElement.querySelector('[data-testid="request-ride-btn"]') as HTMLButtonElement;
      requestBtn.click();
      await fixture.whenStable();

      expect(routerNavigateByUrlSpy).toHaveBeenCalledWith('/login');
    });

    it('deve manter estado de erro quando Tentar novamente ocorre offline e carona não está em cache (CA4)', async () => {
      isOfflineSignal.set(true);
      getRideByIdSpy.mockResolvedValue(null);

      const fixture = TestBed.createComponent(RideDetailComponent);
      fixture.componentRef.setInput('resolution', {
        status: 'error',
        rideId: 'ride-123',
      });
      fixture.detectChanges();

      const retryButton = fixture.nativeElement.querySelector('[data-testid="retry-btn"]') as HTMLButtonElement;
      retryButton.click();
      await fixture.whenStable();
      fixture.detectChanges();

      expect(routerNavigateByUrlSpy).not.toHaveBeenCalledWith('/not-found');
      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelector('[data-testid="ride-error-state"]')).toBeTruthy();
    });

    it('deve manter os detalhes da carona e a reserva confirmada visíveis quando a rede cai (CA1, CA4)', () => {
      passengerRequestsSignal.set([
        {
          id: 'req-1',
          ride_id: 'ride-123',
          passenger_id: 'user-1',
          status: 'accepted',
          pin_code: '4829',
          expires_at: '2026-12-10T16:00:00Z',
          created_at: '2026-12-01T10:00:00Z',
        },
      ]);

      const fixture = TestBed.createComponent(RideDetailComponent);
      fixture.componentRef.setInput('resolution', {
        status: 'loaded',
        ride: createRide(),
      });
      fixture.detectChanges();

      isOfflineSignal.set(true);
      window.dispatchEvent(new Event('offline'));
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.textContent).toContain('UTFPR Campus Curitiba');
      expect(compiled.textContent).toContain('Terminal Guadalupe');
      expect(
        compiled.querySelector('[data-testid="active-request-badge"]')?.textContent?.trim(),
      ).toBe('Reserva Confirmada');
    });

    it('desabilita Pedir Carona com aviso visível offline, bloqueia requestRide() e reabilita ao voltar online (CA2, CA3)', async () => {
      const fixture = TestBed.createComponent(RideDetailComponent);
      fixture.componentRef.setInput('resolution', {
        status: 'loaded',
        ride: createRide(),
      });
      fixture.detectChanges();

      const requestBtn = fixture.nativeElement.querySelector(
        '[data-testid="request-ride-btn"]',
      ) as HTMLButtonElement;
      expect(requestBtn.disabled).toBe(false);

      isOfflineSignal.set(true);
      fixture.detectChanges();

      expect(requestBtn.disabled).toBe(true);
      const notice = fixture.nativeElement.querySelector(
        '[data-testid="offline-notice"]',
      ) as HTMLElement | null;
      expect(notice).not.toBeNull();
      expect(notice?.textContent).toContain('Ação indisponível sem conexão com a internet.');

      await fixture.componentInstance.requestRide();
      expect(createRequestSpy).not.toHaveBeenCalled();

      isOfflineSignal.set(false);
      fixture.detectChanges();

      expect(requestBtn.disabled).toBe(false);
      expect(fixture.nativeElement.querySelector('[data-testid="offline-notice"]')).toBeNull();
    });

    it('sai de loading e exibe mensagem clara de erro de conexão se a rede cair ao solicitar reserva (CA5)', async () => {
      let rejectRequest!: (reason?: unknown) => void;
      createRequestSpy.mockImplementationOnce(
        () =>
          new Promise((_resolve, reject) => {
            rejectRequest = reject;
          }),
      );

      const fixture = TestBed.createComponent(RideDetailComponent);
      fixture.componentRef.setInput('resolution', {
        status: 'loaded',
        ride: createRide(),
      });
      fixture.detectChanges();

      const requestBtn = fixture.nativeElement.querySelector(
        '[data-testid="request-ride-btn"]',
      ) as HTMLButtonElement;
      requestBtn.click();
      fixture.detectChanges();

      expect(requestBtn.disabled).toBe(true);
      expect(requestBtn.textContent).toContain('Solicitando...');

      rejectRequest(new TypeError('Failed to fetch'));
      await fixture.whenStable();
      fixture.detectChanges();

      expect(requestBtn.disabled).toBe(false);
      expect(requestBtn.textContent).toContain('Pedir Carona');
      const errorEl = fixture.nativeElement.querySelector(
        '[data-testid="request-error"]',
      ) as HTMLElement | null;
      expect(errorEl?.textContent).toContain(
        'Não foi possível concluir a operação por falta de conexão com a internet.',
      );
    });
  });

  describe('roteamento /rides/:id', () => {
    let authServiceMock: {
      ensureSessionRestored: () => Promise<void>;
      isAuthenticated: () => boolean;
      currentUser: ReturnType<typeof signal<User | null>>;
    };
    let getRideByIdSpy: ReturnType<typeof vi.fn<(id: string) => Promise<Ride | null>>>;

    beforeEach(async () => {
      authServiceMock = {
        ensureSessionRestored: () => Promise.resolve(),
        isAuthenticated: () => false,
        currentUser: signal<User | null>(null),
      };
      getRideByIdSpy = vi.fn<(id: string) => Promise<Ride | null>>();

      await TestBed.configureTestingModule({
        providers: [
          provideRouter(routes, withComponentInputBinding()),
          {
            provide: AuthService,
            useValue: authServiceMock,
          },
          {
            provide: RideService,
            useValue: {
              getRideById: getRideByIdSpy,
            },
          },
          {
            provide: RideRequestService,
            useValue: {
              passengerRequests: signal<PassengerRideRequest[]>([]).asReadonly(),
              loadPassengerRequests: vi.fn().mockResolvedValue([]),
              createRequest: vi.fn(),
            },
          },
        ],
      }).compileComponents();
    });

    it('deve bloquear visitante não autenticado em /rides/:id e redirecionar para /login (CA7)', async () => {
      const harness = await RouterTestingHarness.create();
      await harness.navigateByUrl('/rides/ride-123');

      const router = TestBed.inject(Router);
      expect(router.url).toContain('/login');
      expect(getRideByIdSpy).not.toHaveBeenCalled();
    });

    it('deve carregar e renderizar RideDetailComponent para usuário autenticado em /rides/:id (CA1)', async () => {
      authServiceMock.isAuthenticated = () => true;
      authServiceMock.currentUser.set({
        id: 'user-1',
        name: 'Carlos',
        email: 'carlos@utfpr.edu.br',
        gender: 'male',
        created_at: '2026-01-01T00:00:00Z',
      });
      getRideByIdSpy.mockResolvedValue(createRide());

      const harness = await RouterTestingHarness.create();
      const component = await harness.navigateByUrl('/rides/ride-123', RideDetailComponent);

      expect(component).toBeInstanceOf(RideDetailComponent);
      expect(getRideByIdSpy).toHaveBeenCalledWith('ride-123');
      expect(harness.routeNativeElement?.textContent).toContain('UTFPR Campus Curitiba');
    });

    it('deve exibir detalhes da carona em cache ao abrir /rides/:id já offline (CA4)', async () => {
      authServiceMock.isAuthenticated = () => true;
      authServiceMock.currentUser.set({
        id: 'user-1',
        name: 'Carlos',
        email: 'carlos@utfpr.edu.br',
        gender: 'male',
        created_at: '2026-01-01T00:00:00Z',
      });
      getRideByIdSpy.mockResolvedValue(createRide());

      const harness = await RouterTestingHarness.create();
      const component = await harness.navigateByUrl('/rides/ride-123', RideDetailComponent);

      expect(component).toBeInstanceOf(RideDetailComponent);
      expect(harness.routeNativeElement?.textContent).toContain('UTFPR Campus Curitiba');
      expect(harness.routeNativeElement?.textContent).toContain('Terminal Guadalupe');
    });
  });
});
