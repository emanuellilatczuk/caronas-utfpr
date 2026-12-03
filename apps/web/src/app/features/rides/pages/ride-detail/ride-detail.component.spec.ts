import { Location } from '@angular/common';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../../../../app.routes';
import { Ride } from '../../../../core/models/ride.model';
import { User } from '../../../../core/models/user.model';
import { AuthService } from '../../../../core/services/auth.service';
import { RideService, SessionExpiredError } from '../../../../core/services/ride.service';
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
    let currentUserSignal: ReturnType<typeof signal<User | null>>;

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
            provide: AuthService,
            useValue: {
              currentUser: currentUserSignal.asReadonly(),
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
      expect(text).toContain('Portaria Central');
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
  });
});
