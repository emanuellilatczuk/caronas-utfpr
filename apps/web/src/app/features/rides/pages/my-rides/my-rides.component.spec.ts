import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, RouterLink } from '@angular/router';
import { By } from '@angular/platform-browser';
import { of } from 'rxjs';
import { vi } from 'vitest';
import {
  DriverRideRequest,
  PassengerRideRequest,
} from '../../../../core/models/ride-request.model';
import { Ride } from '../../../../core/models/ride.model';
import { RideRequestService } from '../../../../core/services/ride-request.service';
import { RideService, SessionExpiredError } from '../../../../core/services/ride.service';
import { MyRidesComponent } from './my-rides.component';

describe('MyRidesComponent', () => {
  let fixture: ComponentFixture<MyRidesComponent>;
  let myRidesSignal: ReturnType<typeof signal<Ride[]>>;
  let openRidesSignal: ReturnType<typeof signal<Ride[]>>;
  let inProgressRidesSignal: ReturnType<typeof signal<Ride[]>>;
  let completedRidesSignal: ReturnType<typeof signal<Ride[]>>;
  let cancelledRidesSignal: ReturnType<typeof signal<Ride[]>>;
  let passengerRequestsSignal: ReturnType<typeof signal<PassengerRideRequest[]>>;
  let driverRequestsByRideSignal: ReturnType<typeof signal<Record<string, DriverRideRequest[]>>>;
  let loadMyRidesMock: ReturnType<typeof vi.fn>;
  let countAffectedPassengersMock: ReturnType<typeof vi.fn>;
  let cancelRideMock: ReturnType<typeof vi.fn>;
  let startRideMock: ReturnType<typeof vi.fn>;
  let completeRideMock: ReturnType<typeof vi.fn>;
  let loadPassengerRequestsMock: ReturnType<typeof vi.fn>;
  let cancelRequestMock: ReturnType<typeof vi.fn>;
  let loadDriverRequestsMock: ReturnType<typeof vi.fn>;
  let acceptRequestMock: ReturnType<typeof vi.fn>;
  let rejectRequestMock: ReturnType<typeof vi.fn>;
  let validateBoardingPinMock: ReturnType<typeof vi.fn>;

  const makeRide = (id: string, overrides: Partial<Ride> = {}): Ride => ({
    id,
    driver_id: 'driver-1',
    vehicle_id: 'veh-1',
    origin: 'UTFPR Campus',
    destination: 'Terminal Central',
    meeting_point: 'Portaria Principal',
    departure_time: '2099-05-10T12:00:00.000Z',
    total_seats: 4,
    available_seats: 3,
    women_only: false,
    status: 'open',
    created_at: '2026-01-01T00:00:00.000Z',
    vehicle: {
      id: 'veh-1',
      brand_model: 'Toyota Corolla',
      color: 'Prata',
    },
    ...overrides,
  });

  const makePassengerRequest = (
    id: string,
    overrides: Partial<PassengerRideRequest> = {},
  ): PassengerRideRequest => ({
    id,
    ride_id: 'ride-1',
    passenger_id: 'passenger-1',
    status: 'pending',
    expires_at: '2099-05-10T10:00:00.000Z',
    created_at: '2026-01-01T00:00:00.000Z',
    ride: makeRide('ride-1'),
    ...overrides,
  });

  const makeDriverRequest = (
    id: string,
    overrides: Partial<DriverRideRequest> = {},
  ): DriverRideRequest => ({
    id,
    ride_id: 'ride-1',
    passenger_id: 'passenger-1',
    status: 'pending',
    expires_at: '2099-05-10T10:00:00.000Z',
    created_at: '2026-01-01T00:00:00.000Z',
    passenger: {
      id: 'passenger-1',
      name: 'Ana Paula',
      gender: 'female',
    },
    ...overrides,
  });

  beforeEach(async () => {
    myRidesSignal = signal<Ride[]>([]);
    openRidesSignal = signal<Ride[]>([]);
    inProgressRidesSignal = signal<Ride[]>([]);
    completedRidesSignal = signal<Ride[]>([]);
    cancelledRidesSignal = signal<Ride[]>([]);
    passengerRequestsSignal = signal<PassengerRideRequest[]>([]);
    driverRequestsByRideSignal = signal<Record<string, DriverRideRequest[]>>({});
    loadMyRidesMock = vi.fn().mockResolvedValue([]);
    countAffectedPassengersMock = vi.fn().mockResolvedValue(0);
    cancelRideMock = vi.fn().mockResolvedValue(undefined);
    startRideMock = vi.fn().mockResolvedValue(undefined);
    completeRideMock = vi.fn().mockResolvedValue(undefined);
    loadPassengerRequestsMock = vi.fn().mockResolvedValue([]);
    cancelRequestMock = vi.fn().mockResolvedValue(undefined);
    loadDriverRequestsMock = vi.fn().mockResolvedValue([]);
    acceptRequestMock = vi.fn().mockResolvedValue(undefined);
    rejectRequestMock = vi.fn().mockResolvedValue(undefined);
    validateBoardingPinMock = vi.fn().mockResolvedValue(true);

    await TestBed.configureTestingModule({
      imports: [MyRidesComponent],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            queryParamMap: of(convertToParamMap({})),
          },
        },
        {
          provide: RideService,
          useValue: {
            myRides: myRidesSignal.asReadonly(),
            openRides: openRidesSignal.asReadonly(),
            inProgressRides: inProgressRidesSignal.asReadonly(),
            completedRides: completedRidesSignal.asReadonly(),
            cancelledRides: cancelledRidesSignal.asReadonly(),
            loadMyRides: loadMyRidesMock,
            countAffectedPassengers: countAffectedPassengersMock,
            cancelRide: cancelRideMock,
            startRide: startRideMock,
            completeRide: completeRideMock,
          },
        },
        {
          provide: RideRequestService,
          useValue: {
            passengerRequests: passengerRequestsSignal.asReadonly(),
            driverRequestsByRide: driverRequestsByRideSignal.asReadonly(),
            loadPassengerRequests: loadPassengerRequestsMock,
            cancelRequest: cancelRequestMock,
            loadDriverRequests: loadDriverRequestsMock,
            acceptRequest: acceptRequestMock,
            rejectRequest: rejectRequestMock,
            validateBoardingPin: validateBoardingPinMock,
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(MyRidesComponent);
  });

  it('agrupa caronas em Abertas, Concluídas e Canceladas com os campos corretos de cada status (CA4)', async () => {
    const openFuture = makeRide('open-future', {
      origin: 'UTFPR Centro',
      destination: 'Jardim das Flores',
      meeting_point: 'Entrada principal',
      available_seats: 2,
      total_seats: 4,
      women_only: true,
      status: 'open',
      departure_time: '2099-05-10T15:30:00.000Z',
      vehicle: { id: 'veh-1', brand_model: 'Toyota Corolla', color: 'Prata' },
    });
    const openPast = makeRide('open-past', {
      origin: 'UTFPR Sede',
      destination: 'Rodoviária',
      meeting_point: 'Bloco A',
      available_seats: 1,
      total_seats: 3,
      women_only: false,
      status: 'open',
      departure_time: '2020-01-10T10:00:00.000Z',
      vehicle: { id: 'veh-2', brand_model: 'Fiat Uno', color: 'Branco' },
    });
    // TODO #4: transição para completed será implementada na US05 (#4); aqui usamos dado de seed.
    const completed = makeRide('completed-1', {
      origin: 'Campus Ecoville',
      destination: 'Centro Cívico',
      status: 'completed',
      departure_time: '2025-03-10T14:00:00.000Z',
    });
    const cancelled = makeRide('cancelled-1', {
      origin: 'UTFPR Neoville',
      destination: 'Pinheirinho',
      status: 'cancelled',
      departure_time: '2025-04-10T18:00:00.000Z',
    });

    myRidesSignal.set([openFuture, openPast, completed, cancelled]);
    openRidesSignal.set([openFuture, openPast]);
    completedRidesSignal.set([completed]);
    cancelledRidesSignal.set([cancelled]);

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(loadMyRidesMock).toHaveBeenCalledTimes(1);

    const openGroup = fixture.nativeElement.querySelector('[data-testid="group-open"]') as HTMLElement;
    expect(openGroup).toBeTruthy();
    expect(openGroup.textContent).toContain('UTFPR Centro');
    expect(openGroup.textContent).toContain('Jardim das Flores');
    expect(openGroup.textContent).toContain('2/4');
    expect(openGroup.textContent).toContain('Toyota Corolla');
    expect(openGroup.textContent).toContain('Prata');
    expect(openGroup.textContent).toContain('Elas por Elas');
    expect(openGroup.textContent).toContain('UTFPR Sede');
    expect(openGroup.textContent).toContain('Rodoviária');

    const openCards = openGroup.querySelectorAll('[data-testid="ride-card-open"]');
    expect(openCards.length).toBe(2);
    expect(openCards[0].querySelector('[data-testid="cancel-ride-btn"]')?.textContent).toContain(
      'Cancelar Carona',
    );
    expect(openCards[1].textContent).not.toContain('Elas por Elas');

    const completedGroup = fixture.nativeElement.querySelector(
      '[data-testid="group-completed"]',
    ) as HTMLElement;
    expect(completedGroup).toBeTruthy();
    expect(completedGroup.textContent).toContain('Campus Ecoville');
    expect(completedGroup.textContent).toContain('Centro Cívico');
    expect(completedGroup.textContent).toContain('Concluída');
    expect(completedGroup.querySelector('[data-testid="cancel-ride-btn"]')).toBeNull();

    const cancelledGroup = fixture.nativeElement.querySelector(
      '[data-testid="group-cancelled"]',
    ) as HTMLElement;
    expect(cancelledGroup).toBeTruthy();
    expect(cancelledGroup.textContent).toContain('UTFPR Neoville');
    expect(cancelledGroup.textContent).toContain('Pinheirinho');
    expect(cancelledGroup.textContent).toContain('Cancelada');
    expect(cancelledGroup.querySelector('[data-testid="cancel-ride-btn"]')).toBeNull();
  });

  it('exibe estado vazio com atalho para /rides/new quando não há caronas (CA4)', async () => {
    myRidesSignal.set([]);
    openRidesSignal.set([]);
    completedRidesSignal.set([]);
    cancelledRidesSignal.set([]);

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const emptyState = fixture.nativeElement.querySelector(
      '[data-testid="empty-my-rides"]',
    ) as HTMLElement;
    expect(emptyState).toBeTruthy();
    expect(emptyState.textContent).toContain('Publicar carona');

    const links = fixture.debugElement.queryAll(By.directive(RouterLink));
    const publishLink = links.find((de) => de.nativeElement.getAttribute('href') === '/rides/new');
    expect(publishLink).toBeTruthy();
  });

  it('exibe aba Como motorista ativa por padrão e alterna para Como passageiro ao clicar na aba', async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const driverTab = fixture.nativeElement.querySelector(
      '[data-testid="tab-driver"]',
    ) as HTMLButtonElement;
    const passengerTab = fixture.nativeElement.querySelector(
      '[data-testid="tab-passenger"]',
    ) as HTMLButtonElement;
    expect(driverTab.getAttribute('aria-selected')).toBe('true');
    expect(passengerTab.getAttribute('aria-selected')).toBe('false');

    passengerTab.click();
    fixture.detectChanges();

    expect(passengerTab.getAttribute('aria-selected')).toBe('true');
    const emptyPassenger = fixture.nativeElement.querySelector(
      '[data-testid="empty-passenger-requests"]',
    ) as HTMLElement;
    expect(emptyPassenger).toBeTruthy();
  });

  it('cancela carona aberta ao acionar Cancelar Carona e confirmar no diálogo (CA6)', async () => {
    const openRide = makeRide('open-1', { status: 'open' });
    myRidesSignal.set([openRide]);
    openRidesSignal.set([openRide]);
    cancelledRidesSignal.set([]);

    cancelRideMock.mockImplementation(async () => {
      const cancelledRide = { ...openRide, status: 'cancelled' as const };
      myRidesSignal.set([cancelledRide]);
      openRidesSignal.set([]);
      cancelledRidesSignal.set([cancelledRide]);
      return cancelledRide;
    });

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const cancelBtn = fixture.nativeElement.querySelector(
      '[data-testid="cancel-ride-btn"]',
    ) as HTMLButtonElement;
    cancelBtn.click();
    await fixture.whenStable();
    fixture.detectChanges();

    const confirmBtn = fixture.nativeElement.querySelector(
      '[data-testid="confirm-cancel-btn"]',
    ) as HTMLButtonElement;
    expect(confirmBtn).toBeTruthy();

    confirmBtn.click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(cancelRideMock).toHaveBeenCalledWith('open-1');
    expect(
      fixture.nativeElement.querySelector('[data-testid="group-open"] [data-testid="ride-card-open"]'),
    ).toBeNull();
    expect(
      fixture.nativeElement.querySelectorAll(
        '[data-testid="group-cancelled"] [data-testid="ride-card-cancelled"]',
      ).length,
    ).toBe(1);
    expect(fixture.nativeElement.querySelector('[data-testid="confirm-cancel-btn"]')).toBeNull();
  });

  it('não cancela quando o motorista desiste no diálogo de confirmação', async () => {
    const openRide = makeRide('open-1', { status: 'open' });
    myRidesSignal.set([openRide]);
    openRidesSignal.set([openRide]);

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    (fixture.nativeElement.querySelector('[data-testid="cancel-ride-btn"]') as HTMLButtonElement).click();
    await fixture.whenStable();
    fixture.detectChanges();

    const dismissBtn = fixture.nativeElement.querySelector(
      '[data-testid="dismiss-cancel-btn"]',
    ) as HTMLButtonElement;
    expect(dismissBtn).toBeTruthy();
    dismissBtn.click();
    fixture.detectChanges();

    expect(cancelRideMock).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('[data-testid="confirm-cancel-btn"]')).toBeNull();
    expect(
      fixture.nativeElement.querySelectorAll(
        '[data-testid="group-open"] [data-testid="ride-card-open"]',
      ).length,
    ).toBe(1);
  });

  it('mantém o status, exibe mensagem de erro e evita envio duplo quando cancelRide falha (CA12)', async () => {
    const openRide = makeRide('open-1', { status: 'open' });
    myRidesSignal.set([openRide]);
    openRidesSignal.set([openRide]);

    let rejectCancel!: (reason?: unknown) => void;
    cancelRideMock.mockImplementation(
      () =>
        new Promise((_resolve, reject) => {
          rejectCancel = reject;
        }),
    );

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    (fixture.nativeElement.querySelector('[data-testid="cancel-ride-btn"]') as HTMLButtonElement).click();
    await fixture.whenStable();
    fixture.detectChanges();

    const confirmBtn = fixture.nativeElement.querySelector(
      '[data-testid="confirm-cancel-btn"]',
    ) as HTMLButtonElement;
    confirmBtn.click();
    fixture.detectChanges();

    // Durante requisição pendente: botão desabilitado e segundo clique não dispara nova chamada
    expect(confirmBtn.disabled).toBe(true);
    confirmBtn.click();
    expect(cancelRideMock).toHaveBeenCalledTimes(1);

    rejectCancel(new Error('Não foi possível cancelar a carona. Tente novamente.'));
    await fixture.whenStable();
    fixture.detectChanges();

    const errorAlert = fixture.nativeElement.querySelector(
      '[data-testid="cancel-error"]',
    ) as HTMLElement;
    expect(errorAlert).toBeTruthy();
    expect(errorAlert.textContent).toContain(
      'Não foi possível cancelar a carona. Tente novamente.',
    );
    expect(confirmBtn.disabled).toBe(false);
    expect(
      fixture.nativeElement.querySelectorAll(
        '[data-testid="group-open"] [data-testid="ride-card-open"]',
      ).length,
    ).toBe(1);
    expect(
      fixture.nativeElement.querySelector(
        '[data-testid="group-cancelled"] [data-testid="ride-card-cancelled"]',
      ),
    ).toBeNull();
  });

  it('mostra quantos passageiros serão afetados no diálogo de cancelamento e não cancela se desistir (CA7)', async () => {
    const openRide = makeRide('open-with-passengers', { status: 'open' });
    myRidesSignal.set([openRide]);
    openRidesSignal.set([openRide]);
    countAffectedPassengersMock.mockResolvedValue(2);

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    (
      fixture.nativeElement.querySelector('[data-testid="cancel-ride-btn"]') as HTMLButtonElement
    ).click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(countAffectedPassengersMock).toHaveBeenCalledWith('open-with-passengers');
    const dialog = fixture.nativeElement.querySelector('[role="dialog"]') as HTMLElement;
    expect(dialog).toBeTruthy();
    expect(dialog.textContent).toContain('2 passageiros');

    // Ao desistir, não chama cancelRide
    (
      fixture.nativeElement.querySelector('[data-testid="dismiss-cancel-btn"]') as HTMLButtonElement
    ).click();
    fixture.detectChanges();

    expect(cancelRideMock).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('[role="dialog"]')).toBeNull();
  });

  it('exibe erro na tela e não abre diálogo com contagem falsa 0 quando countAffectedPassengers falha', async () => {
    const openRide = makeRide('open-error-count', { status: 'open' });
    myRidesSignal.set([openRide]);
    openRidesSignal.set([openRide]);
    countAffectedPassengersMock.mockRejectedValue(
      new Error('Não foi possível verificar os passageiros afetados. Tente novamente.'),
    );

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    (
      fixture.nativeElement.querySelector('[data-testid="cancel-ride-btn"]') as HTMLButtonElement
    ).click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="dialog"]')).toBeNull();
    const errorAlert = fixture.nativeElement.querySelector(
      '[data-testid="request-cancel-error"]',
    ) as HTMLElement;
    expect(errorAlert).toBeTruthy();
    expect(errorAlert.textContent).toContain(
      'Não foi possível verificar os passageiros afetados. Tente novamente.',
    );
  });

  it('não abre diálogo nem exibe erro falso quando countAffectedPassengers falha com SessionExpiredError', async () => {
    const openRide = makeRide('open-401-count', { status: 'open' });
    myRidesSignal.set([openRide]);
    openRidesSignal.set([openRide]);
    countAffectedPassengersMock.mockRejectedValue(new SessionExpiredError());

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    (
      fixture.nativeElement.querySelector('[data-testid="cancel-ride-btn"]') as HTMLButtonElement
    ).click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="dialog"]')).toBeNull();
    expect(fixture.nativeElement.querySelector('[data-testid="request-cancel-error"]')).toBeNull();
  });

  describe('Aba Como passageiro (US05 Tarefa 5)', () => {
    it('seleciona aba Como passageiro via query param tab=passenger e carrega solicitações (CA2, CA11)', async () => {
      TestBed.resetTestingModule();
      await TestBed.configureTestingModule({
        imports: [MyRidesComponent],
        providers: [
          provideRouter([]),
          {
            provide: ActivatedRoute,
            useValue: {
              queryParamMap: of(convertToParamMap({ tab: 'passenger' })),
            },
          },
          {
            provide: RideService,
            useValue: {
              myRides: myRidesSignal.asReadonly(),
              openRides: openRidesSignal.asReadonly(),
              inProgressRides: inProgressRidesSignal.asReadonly(),
              completedRides: completedRidesSignal.asReadonly(),
              cancelledRides: cancelledRidesSignal.asReadonly(),
              loadMyRides: loadMyRidesMock,
              countAffectedPassengers: countAffectedPassengersMock,
              cancelRide: cancelRideMock,
              startRide: startRideMock,
              completeRide: completeRideMock,
            },
          },
          {
            provide: RideRequestService,
            useValue: {
              passengerRequests: passengerRequestsSignal.asReadonly(),
              loadPassengerRequests: loadPassengerRequestsMock,
              cancelRequest: cancelRequestMock,
            },
          },
        ],
      }).compileComponents();

      fixture = TestBed.createComponent(MyRidesComponent);
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      const passengerTab = fixture.nativeElement.querySelector(
        '[data-testid="tab-passenger"]',
      ) as HTMLButtonElement;
      expect(passengerTab.getAttribute('aria-selected')).toBe('true');
      expect(loadPassengerRequestsMock).toHaveBeenCalledTimes(1);
    });

    it('renderiza estados pending, accepted com PIN de 4 dígitos, rejected e expired na aba Como passageiro (CA2)', async () => {
      const pendingReq = makePassengerRequest('req-pending', {
        status: 'pending',
        ride: makeRide('ride-p', { origin: 'Campus Curitiba', destination: 'Centro' }),
      });
      const acceptedReq = makePassengerRequest('req-accepted', {
        status: 'accepted',
        pin_code: '4829',
        ride: makeRide('ride-a', { origin: 'Campus Ecoville', destination: 'Batel' }),
      });
      const rejectedReq = makePassengerRequest('req-rejected', {
        status: 'rejected',
        ride: makeRide('ride-r', { origin: 'Neoville', destination: 'Portão' }),
      });
      const expiredReq = makePassengerRequest('req-expired', {
        status: 'expired',
        ride: makeRide('ride-e', { origin: 'Sede Centro', destination: 'Pinheirinho' }),
      });

      passengerRequestsSignal.set([pendingReq, acceptedReq, rejectedReq, expiredReq]);

      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      (
        fixture.nativeElement.querySelector('[data-testid="tab-passenger"]') as HTMLButtonElement
      ).click();
      fixture.detectChanges();

      const pendingCard = fixture.nativeElement.querySelector(
        '[data-testid="passenger-request-card-req-pending"]',
      ) as HTMLElement;
      expect(pendingCard).toBeTruthy();
      expect(pendingCard.textContent).toContain('Solicitação Pendente');
      expect(
        pendingCard.querySelector('[data-testid="cancel-pending-request-btn"]'),
      ).toBeTruthy();

      const acceptedCard = fixture.nativeElement.querySelector(
        '[data-testid="passenger-request-card-req-accepted"]',
      ) as HTMLElement;
      expect(acceptedCard).toBeTruthy();
      expect(acceptedCard.textContent).toContain('Reserva Confirmada');
      const pinDisplay = acceptedCard.querySelector(
        '[data-testid="boarding-pin-code"]',
      ) as HTMLElement;
      expect(pinDisplay).toBeTruthy();
      expect(pinDisplay.textContent?.trim()).toBe('4829');
      expect(
        acceptedCard.querySelector('[data-testid="cancel-accepted-request-btn"]'),
      ).toBeTruthy();

      const rejectedCard = fixture.nativeElement.querySelector(
        '[data-testid="passenger-request-card-req-rejected"]',
      ) as HTMLElement;
      expect(rejectedCard).toBeTruthy();
      expect(rejectedCard.textContent).toContain('Recusada');
      expect(rejectedCard.querySelector('button')).toBeNull();

      const expiredCard = fixture.nativeElement.querySelector(
        '[data-testid="passenger-request-card-req-expired"]',
      ) as HTMLElement;
      expect(expiredCard).toBeTruthy();
      expect(expiredCard.textContent).toContain('Expirada');
      expect(expiredCard.querySelector('button')).toBeNull();
    });

    it('cancela solicitação pending em 1 clique sem diálogo e muda para Cancelada (CA9)', async () => {
      const pendingReq = makePassengerRequest('req-pending-1', { status: 'pending' });
      passengerRequestsSignal.set([pendingReq]);

      cancelRequestMock.mockImplementation(async (req: PassengerRideRequest) => {
        const updated = { ...req, status: 'cancelled' as const };
        passengerRequestsSignal.set([updated]);
        return updated;
      });

      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      (
        fixture.nativeElement.querySelector('[data-testid="tab-passenger"]') as HTMLButtonElement
      ).click();
      fixture.detectChanges();

      const cancelBtn = fixture.nativeElement.querySelector(
        '[data-testid="cancel-pending-request-btn"]',
      ) as HTMLButtonElement;
      cancelBtn.click();
      await fixture.whenStable();
      fixture.detectChanges();

      expect(cancelRequestMock).toHaveBeenCalledWith(pendingReq);
      expect(fixture.nativeElement.querySelector('[role="dialog"]')).toBeNull();
      const card = fixture.nativeElement.querySelector(
        '[data-testid="passenger-request-card-req-pending-1"]',
      ) as HTMLElement;
      expect(card.textContent).toContain('Cancelada');
    });

    it('cancela reserva accepted somente após confirmação no diálogo (CA10)', async () => {
      const acceptedReq = makePassengerRequest('req-accepted-1', {
        status: 'accepted',
        pin_code: '1234',
      });
      passengerRequestsSignal.set([acceptedReq]);

      cancelRequestMock.mockImplementation(async (req: PassengerRideRequest) => {
        const updated = { ...req, status: 'cancelled' as const };
        passengerRequestsSignal.set([updated]);
        return updated;
      });

      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      (
        fixture.nativeElement.querySelector('[data-testid="tab-passenger"]') as HTMLButtonElement
      ).click();
      fixture.detectChanges();

      (
        fixture.nativeElement.querySelector(
          '[data-testid="cancel-accepted-request-btn"]',
        ) as HTMLButtonElement
      ).click();
      fixture.detectChanges();

      const dialog = fixture.nativeElement.querySelector(
        '[data-testid="passenger-cancel-dialog"]',
      ) as HTMLElement;
      expect(dialog).toBeTruthy();

      // Desistir não cancela
      (
        dialog.querySelector('[data-testid="dismiss-passenger-cancel-btn"]') as HTMLButtonElement
      ).click();
      fixture.detectChanges();
      expect(cancelRequestMock).not.toHaveBeenCalled();
      expect(
        fixture.nativeElement.querySelector('[data-testid="passenger-cancel-dialog"]'),
      ).toBeNull();

      // Abrir novamente e confirmar
      (
        fixture.nativeElement.querySelector(
          '[data-testid="cancel-accepted-request-btn"]',
        ) as HTMLButtonElement
      ).click();
      fixture.detectChanges();

      (
        fixture.nativeElement.querySelector(
          '[data-testid="confirm-passenger-cancel-btn"]',
        ) as HTMLButtonElement
      ).click();
      await fixture.whenStable();
      fixture.detectChanges();

      expect(cancelRequestMock).toHaveBeenCalledWith(acceptedReq);
      expect(
        fixture.nativeElement.querySelector('[data-testid="passenger-cancel-dialog"]'),
      ).toBeNull();
      const card = fixture.nativeElement.querySelector(
        '[data-testid="passenger-request-card-req-accepted-1"]',
      ) as HTMLElement;
      expect(card.textContent).toContain('Cancelada');
    });

    it('preserva estado anterior, evita duplo clique e exibe erro em falha de rede ao cancelar solicitação (CA13)', async () => {
      const pendingReq = makePassengerRequest('req-pending-err', { status: 'pending' });
      passengerRequestsSignal.set([pendingReq]);

      let rejectCancel!: (reason?: unknown) => void;
      cancelRequestMock.mockImplementation(
        () =>
          new Promise((_resolve, reject) => {
            rejectCancel = reject;
          }),
      );

      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      (
        fixture.nativeElement.querySelector('[data-testid="tab-passenger"]') as HTMLButtonElement
      ).click();
      fixture.detectChanges();

      const cancelBtn = fixture.nativeElement.querySelector(
        '[data-testid="cancel-pending-request-btn"]',
      ) as HTMLButtonElement;
      cancelBtn.click();
      fixture.detectChanges();

      expect(cancelBtn.disabled).toBe(true);
      cancelBtn.click();
      expect(cancelRequestMock).toHaveBeenCalledTimes(1);

      rejectCancel(new Error('Não foi possível cancelar a solicitação. Tente novamente.'));
      await fixture.whenStable();
      fixture.detectChanges();

      expect(cancelBtn.disabled).toBe(false);
      const errorAlert = fixture.nativeElement.querySelector(
        '[data-testid="passenger-action-error"]',
      ) as HTMLElement;
      expect(errorAlert).toBeTruthy();
      expect(errorAlert.textContent).toContain(
        'Não foi possível cancelar a solicitação. Tente novamente.',
      );
      const card = fixture.nativeElement.querySelector(
        '[data-testid="passenger-request-card-req-pending-err"]',
      ) as HTMLElement;
      expect(card.textContent).toContain('Solicitação Pendente');
    });

    it('não exibe erro falso quando cancelRequest falha com SessionExpiredError (CA13)', async () => {
      const pendingReq = makePassengerRequest('req-pending-401', { status: 'pending' });
      passengerRequestsSignal.set([pendingReq]);
      cancelRequestMock.mockRejectedValue(new SessionExpiredError());

      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      (
        fixture.nativeElement.querySelector('[data-testid="tab-passenger"]') as HTMLButtonElement
      ).click();
      fixture.detectChanges();

      (
        fixture.nativeElement.querySelector(
          '[data-testid="cancel-pending-request-btn"]',
        ) as HTMLButtonElement
      ).click();
      await fixture.whenStable();
      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector('[data-testid="passenger-action-error"]'),
      ).toBeNull();
    });
  });

  describe('Aba Como motorista — solicitações pendentes (US05 Tarefa 6)', () => {
    it('carrega e lista apenas solicitações pending nos cards das caronas abertas do motorista', async () => {
      const openRide = makeRide('ride-open-1', { available_seats: 2, total_seats: 4 });
      myRidesSignal.set([openRide]);
      openRidesSignal.set([openRide]);
      loadMyRidesMock.mockResolvedValue([openRide]);

      const pendingReq = makeDriverRequest('req-p1', {
        ride_id: 'ride-open-1',
        status: 'pending',
        passenger: { id: 'p-1', name: 'Carlos Silva', gender: 'male' },
      });
      const acceptedReq = makeDriverRequest('req-a1', {
        ride_id: 'ride-open-1',
        status: 'accepted',
        passenger: { id: 'p-2', name: 'Mariana Souza', gender: 'female' },
      });
      driverRequestsByRideSignal.set({
        'ride-open-1': [pendingReq, acceptedReq],
      });

      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      expect(loadDriverRequestsMock).toHaveBeenCalledWith(openRide);
      const pendingList = fixture.nativeElement.querySelector(
        '[data-testid="driver-pending-requests"]',
      ) as HTMLElement;
      expect(pendingList).toBeTruthy();
      expect(pendingList.textContent).toContain('Carlos Silva');
      expect(pendingList.textContent).not.toContain('Mariana Souza');
      expect(
        pendingList.querySelector('[data-testid="accept-request-btn"]'),
      ).toBeTruthy();
      expect(
        pendingList.querySelector('[data-testid="reject-request-btn"]'),
      ).toBeTruthy();
    });

    it('aceita solicitação pendente com loading por ação, evita duplo clique e recarrega caronas (CA3, CA13)', async () => {
      const openRide = makeRide('ride-open-1', { available_seats: 2, total_seats: 4 });
      const updatedRide = makeRide('ride-open-1', { available_seats: 1, total_seats: 4 });
      myRidesSignal.set([openRide]);
      openRidesSignal.set([openRide]);
      loadMyRidesMock.mockResolvedValue([openRide]);

      const pendingReq = makeDriverRequest('req-p1', {
        ride_id: 'ride-open-1',
        status: 'pending',
        passenger: { id: 'p-1', name: 'Carlos Silva', gender: 'male' },
      });
      driverRequestsByRideSignal.set({ 'ride-open-1': [pendingReq] });

      let resolveAccept!: (value: DriverRideRequest) => void;
      acceptRequestMock.mockImplementation(
        () =>
          new Promise<DriverRideRequest>((resolve) => {
            resolveAccept = resolve;
          }),
      );

      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      const acceptBtn = fixture.nativeElement.querySelector(
        '[data-testid="accept-request-btn"]',
      ) as HTMLButtonElement;
      const rejectBtn = fixture.nativeElement.querySelector(
        '[data-testid="reject-request-btn"]',
      ) as HTMLButtonElement;

      acceptBtn.click();
      fixture.detectChanges();

      expect(acceptBtn.disabled).toBe(true);
      expect(rejectBtn.disabled).toBe(true);
      expect(acceptBtn.textContent).toContain('Aceitando...');

      acceptBtn.click();
      expect(acceptRequestMock).toHaveBeenCalledTimes(1);
      expect(acceptRequestMock).toHaveBeenCalledWith('req-p1', openRide);

      loadMyRidesMock.mockImplementation(async () => {
        myRidesSignal.set([updatedRide]);
        openRidesSignal.set([updatedRide]);
        return [updatedRide];
      });
      driverRequestsByRideSignal.set({
        'ride-open-1': [{ ...pendingReq, status: 'accepted' }],
      });
      resolveAccept({ ...pendingReq, status: 'accepted' });

      await fixture.whenStable();
      fixture.detectChanges();

      expect(loadMyRidesMock).toHaveBeenCalledTimes(2);
      const rideCard = fixture.nativeElement.querySelector(
        '[data-testid="ride-card-open"]',
      ) as HTMLElement;
      expect(rideCard.textContent).toContain('1/4');
      expect(
        fixture.nativeElement.querySelector('[data-testid="driver-request-item-req-p1"]'),
      ).toBeNull();
    });

    it('recusa solicitação pendente com loading por ação e mantém vagas inalteradas (CA4, CA13)', async () => {
      const openRide = makeRide('ride-open-1', { available_seats: 2, total_seats: 4 });
      myRidesSignal.set([openRide]);
      openRidesSignal.set([openRide]);
      loadMyRidesMock.mockResolvedValue([openRide]);

      const pendingReq = makeDriverRequest('req-p2', {
        ride_id: 'ride-open-1',
        status: 'pending',
        passenger: { id: 'p-2', name: 'Lucas Lima', gender: 'male' },
      });
      driverRequestsByRideSignal.set({ 'ride-open-1': [pendingReq] });

      let resolveReject!: (value: DriverRideRequest) => void;
      rejectRequestMock.mockImplementation(
        () =>
          new Promise<DriverRideRequest>((resolve) => {
            resolveReject = resolve;
          }),
      );

      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      const acceptBtn = fixture.nativeElement.querySelector(
        '[data-testid="accept-request-btn"]',
      ) as HTMLButtonElement;
      const rejectBtn = fixture.nativeElement.querySelector(
        '[data-testid="reject-request-btn"]',
      ) as HTMLButtonElement;

      rejectBtn.click();
      fixture.detectChanges();

      expect(rejectBtn.disabled).toBe(true);
      expect(acceptBtn.disabled).toBe(true);
      expect(rejectBtn.textContent).toContain('Recusando...');

      rejectBtn.click();
      expect(rejectRequestMock).toHaveBeenCalledTimes(1);
      expect(rejectRequestMock).toHaveBeenCalledWith('req-p2', openRide);

      driverRequestsByRideSignal.set({
        'ride-open-1': [{ ...pendingReq, status: 'rejected' }],
      });
      resolveReject({ ...pendingReq, status: 'rejected' });

      await fixture.whenStable();
      fixture.detectChanges();

      const rideCard = fixture.nativeElement.querySelector(
        '[data-testid="ride-card-open"]',
      ) as HTMLElement;
      expect(rideCard.textContent).toContain('2/4');
      expect(
        fixture.nativeElement.querySelector('[data-testid="driver-request-item-req-p2"]'),
      ).toBeNull();
    });

    it('exibe mensagem de vagas esgotadas e recarrega dados da carona em disputa simultânea (CA12)', async () => {
      const openRide = makeRide('ride-open-1', { available_seats: 1, total_seats: 4 });
      const reloadedRide = makeRide('ride-open-1', { available_seats: 0, total_seats: 4 });
      myRidesSignal.set([openRide]);
      openRidesSignal.set([openRide]);
      loadMyRidesMock.mockResolvedValue([openRide]);

      const pendingReq = makeDriverRequest('req-p3', {
        ride_id: 'ride-open-1',
        status: 'pending',
        passenger: { id: 'p-3', name: 'Beatriz Alves', gender: 'female' },
      });
      driverRequestsByRideSignal.set({ 'ride-open-1': [pendingReq] });

      acceptRequestMock.mockRejectedValue(
        new Error('Esta carona não possui mais vagas disponíveis'),
      );

      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      loadMyRidesMock.mockImplementation(async () => {
        myRidesSignal.set([reloadedRide]);
        openRidesSignal.set([reloadedRide]);
        return [reloadedRide];
      });
      loadDriverRequestsMock.mockClear();

      (
        fixture.nativeElement.querySelector('[data-testid="accept-request-btn"]') as HTMLButtonElement
      ).click();
      await fixture.whenStable();
      fixture.detectChanges();

      const errorAlert = fixture.nativeElement.querySelector(
        '[data-testid="driver-action-error"]',
      ) as HTMLElement;
      expect(errorAlert).toBeTruthy();
      expect(errorAlert.textContent).toContain('Esta carona não possui mais vagas disponíveis');
      expect(loadMyRidesMock).toHaveBeenCalledTimes(2);
      expect(loadDriverRequestsMock).toHaveBeenCalledWith(reloadedRide);
      const rideCard = fixture.nativeElement.querySelector(
        '[data-testid="ride-card-open"]',
      ) as HTMLElement;
      expect(rideCard.textContent).toContain('0/4');
    });

    it('preserva estado anterior e exibe erro em falha de rede ao aceitar ou recusar (CA13)', async () => {
      const openRide = makeRide('ride-open-1', { available_seats: 2, total_seats: 4 });
      myRidesSignal.set([openRide]);
      openRidesSignal.set([openRide]);
      loadMyRidesMock.mockResolvedValue([openRide]);

      const pendingReq = makeDriverRequest('req-p4', {
        ride_id: 'ride-open-1',
        status: 'pending',
        passenger: { id: 'p-4', name: 'Rafael Costa', gender: 'male' },
      });
      driverRequestsByRideSignal.set({ 'ride-open-1': [pendingReq] });

      rejectRequestMock.mockRejectedValue(
        new Error('Não foi possível recusar a solicitação. Tente novamente.'),
      );

      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      (
        fixture.nativeElement.querySelector('[data-testid="reject-request-btn"]') as HTMLButtonElement
      ).click();
      await fixture.whenStable();
      fixture.detectChanges();

      const errorAlert = fixture.nativeElement.querySelector(
        '[data-testid="driver-action-error"]',
      ) as HTMLElement;
      expect(errorAlert).toBeTruthy();
      expect(errorAlert.textContent).toContain(
        'Não foi possível recusar a solicitação. Tente novamente.',
      );
      expect(
        fixture.nativeElement.querySelector('[data-testid="driver-request-item-req-p4"]'),
      ).toBeTruthy();
      expect(
        (
          fixture.nativeElement.querySelector(
            '[data-testid="reject-request-btn"]',
          ) as HTMLButtonElement
        ).disabled,
      ).toBe(false);
    });

    it('não exibe erro falso quando ação do motorista falha com SessionExpiredError (CA13)', async () => {
      const openRide = makeRide('ride-open-1', { available_seats: 2, total_seats: 4 });
      myRidesSignal.set([openRide]);
      openRidesSignal.set([openRide]);
      loadMyRidesMock.mockResolvedValue([openRide]);

      const pendingReq = makeDriverRequest('req-p5', {
        ride_id: 'ride-open-1',
        status: 'pending',
      });
      driverRequestsByRideSignal.set({ 'ride-open-1': [pendingReq] });
      acceptRequestMock.mockRejectedValue(new SessionExpiredError());

      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      (
        fixture.nativeElement.querySelector('[data-testid="accept-request-btn"]') as HTMLButtonElement
      ).click();
      await fixture.whenStable();
      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector('[data-testid="driver-action-error"]'),
      ).toBeNull();
    });
  });

  describe('Aba Como motorista — validação de PIN, iniciar e finalizar carona (US05 Tarefa 7)', () => {
    it('exibe campo de 4 dígitos e Validar PIN para passageiros confirmados e mantém Iniciar Carona bloqueado sem embarque validado (CA5, CA6)', async () => {
      const openRide = makeRide('ride-open-pin', { available_seats: 2, total_seats: 4 });
      myRidesSignal.set([openRide]);
      openRidesSignal.set([openRide]);
      loadMyRidesMock.mockResolvedValue([openRide]);

      const acceptedReq = makeDriverRequest('req-acc-1', {
        ride_id: 'ride-open-pin',
        status: 'accepted',
        passenger: { id: 'p-1', name: 'Mariana Souza', gender: 'female' },
      });
      driverRequestsByRideSignal.set({ 'ride-open-pin': [acceptedReq] });

      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      const acceptedList = fixture.nativeElement.querySelector(
        '[data-testid="driver-accepted-passengers"]',
      ) as HTMLElement;
      expect(acceptedList).toBeTruthy();
      expect(acceptedList.textContent).toContain('Mariana Souza');

      const pinInput = acceptedList.querySelector(
        '[data-testid="boarding-pin-input-req-acc-1"]',
      ) as HTMLInputElement;
      const validateBtn = acceptedList.querySelector(
        '[data-testid="validate-pin-btn-req-acc-1"]',
      ) as HTMLButtonElement;
      const startBtn = fixture.nativeElement.querySelector(
        '[data-testid="start-ride-btn"]',
      ) as HTMLButtonElement;

      expect(pinInput).toBeTruthy();
      expect(pinInput.maxLength).toBe(4);
      expect(validateBtn).toBeTruthy();
      expect(validateBtn.textContent).toContain('Validar PIN');
      expect(startBtn).toBeTruthy();
      expect(startBtn.textContent).toContain('Iniciar Carona');
      expect(startBtn.disabled).toBe(true);
    });

    it('valida PIN via RPC, exibe confirmação visual do passageiro embarcado e habilita Iniciar Carona sem iniciar automaticamente (CA5, CA13)', async () => {
      const openRide = makeRide('ride-open-pin', { available_seats: 2, total_seats: 4 });
      myRidesSignal.set([openRide]);
      openRidesSignal.set([openRide]);
      loadMyRidesMock.mockResolvedValue([openRide]);

      const acceptedReq = makeDriverRequest('req-acc-1', {
        ride_id: 'ride-open-pin',
        status: 'accepted',
        passenger: { id: 'p-1', name: 'Mariana Souza', gender: 'female' },
      });
      driverRequestsByRideSignal.set({ 'ride-open-pin': [acceptedReq] });

      let resolveValidate!: (value: boolean) => void;
      validateBoardingPinMock.mockImplementation(
        () =>
          new Promise<boolean>((resolve) => {
            resolveValidate = resolve;
          }),
      );

      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      const pinInput = fixture.nativeElement.querySelector(
        '[data-testid="boarding-pin-input-req-acc-1"]',
      ) as HTMLInputElement;
      pinInput.value = '4829';
      pinInput.dispatchEvent(new Event('input'));
      fixture.detectChanges();

      const validateBtn = fixture.nativeElement.querySelector(
        '[data-testid="validate-pin-btn-req-acc-1"]',
      ) as HTMLButtonElement;
      validateBtn.click();
      fixture.detectChanges();

      expect(validateBtn.disabled).toBe(true);
      expect(validateBtn.textContent).toContain('Validando...');
      validateBtn.click();
      expect(validateBoardingPinMock).toHaveBeenCalledTimes(1);
      expect(validateBoardingPinMock).toHaveBeenCalledWith('req-acc-1', 'ride-open-pin', '4829');

      driverRequestsByRideSignal.set({
        'ride-open-pin': [{ ...acceptedReq, validated_at: '2026-12-03T15:00:00.000Z' }],
      });
      resolveValidate(true);

      await fixture.whenStable();
      fixture.detectChanges();

      expect(startRideMock).not.toHaveBeenCalled();
      const validatedBadge = fixture.nativeElement.querySelector(
        '[data-testid="boarding-validated-badge-req-acc-1"]',
      ) as HTMLElement;
      expect(validatedBadge).toBeTruthy();
      expect(validatedBadge.textContent).toContain('Embarque validado');
      expect(
        fixture.nativeElement.querySelector('[data-testid="boarding-pin-input-req-acc-1"]'),
      ).toBeNull();

      const startBtn = fixture.nativeElement.querySelector(
        '[data-testid="start-ride-btn"]',
      ) as HTMLButtonElement;
      expect(startBtn.disabled).toBe(false);
    });

    it('exibe mensagem de PIN inválido em divergência, não registra embarque e mantém Iniciar Carona bloqueado (CA6)', async () => {
      const openRide = makeRide('ride-open-pin', { available_seats: 2, total_seats: 4 });
      myRidesSignal.set([openRide]);
      openRidesSignal.set([openRide]);
      loadMyRidesMock.mockResolvedValue([openRide]);

      const acceptedReq = makeDriverRequest('req-acc-1', {
        ride_id: 'ride-open-pin',
        status: 'accepted',
        passenger: { id: 'p-1', name: 'Mariana Souza', gender: 'female' },
      });
      driverRequestsByRideSignal.set({ 'ride-open-pin': [acceptedReq] });
      validateBoardingPinMock.mockResolvedValue(false);

      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      const pinInput = fixture.nativeElement.querySelector(
        '[data-testid="boarding-pin-input-req-acc-1"]',
      ) as HTMLInputElement;
      pinInput.value = '0000';
      pinInput.dispatchEvent(new Event('input'));
      fixture.detectChanges();

      (
        fixture.nativeElement.querySelector(
          '[data-testid="validate-pin-btn-req-acc-1"]',
        ) as HTMLButtonElement
      ).click();
      await fixture.whenStable();
      fixture.detectChanges();

      const pinError = fixture.nativeElement.querySelector(
        '[data-testid="pin-validation-error-req-acc-1"]',
      ) as HTMLElement;
      expect(pinError).toBeTruthy();
      expect(pinError.textContent).toContain('PIN inválido. Verifique o código com o passageiro');
      expect(
        fixture.nativeElement.querySelector('[data-testid="boarding-validated-badge-req-acc-1"]'),
      ).toBeNull();
      expect(
        (
          fixture.nativeElement.querySelector(
            '[data-testid="start-ride-btn"]',
          ) as HTMLButtonElement
        ).disabled,
      ).toBe(true);
    });

    it('inicia carona open com embarque validado, move para seção Em andamento no topo e exibe Finalizar Carona (CA7, CA13)', async () => {
      const openRide = makeRide('ride-open-start', { status: 'open', available_seats: 2 });
      const inProgressRide = makeRide('ride-open-start', { status: 'in_progress', available_seats: 2 });
      myRidesSignal.set([openRide]);
      openRidesSignal.set([openRide]);
      inProgressRidesSignal.set([]);
      loadMyRidesMock.mockResolvedValue([openRide]);

      const validatedReq = makeDriverRequest('req-acc-1', {
        ride_id: 'ride-open-start',
        status: 'accepted',
        validated_at: '2026-12-03T15:00:00.000Z',
      });
      driverRequestsByRideSignal.set({ 'ride-open-start': [validatedReq] });

      let resolveStart!: (value: Ride) => void;
      startRideMock.mockImplementation(
        () =>
          new Promise<Ride>((resolve) => {
            resolveStart = resolve;
          }),
      );

      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      const startBtn = fixture.nativeElement.querySelector(
        '[data-testid="start-ride-btn"]',
      ) as HTMLButtonElement;
      expect(startBtn.disabled).toBe(false);

      startBtn.click();
      fixture.detectChanges();

      expect(startBtn.disabled).toBe(true);
      expect(startBtn.textContent).toContain('Iniciando...');
      startBtn.click();
      expect(startRideMock).toHaveBeenCalledTimes(1);
      expect(startRideMock).toHaveBeenCalledWith('ride-open-start');

      myRidesSignal.set([inProgressRide]);
      openRidesSignal.set([]);
      inProgressRidesSignal.set([inProgressRide]);
      resolveStart(inProgressRide);

      await fixture.whenStable();
      fixture.detectChanges();

      const inProgressGroup = fixture.nativeElement.querySelector(
        '[data-testid="group-in-progress"]',
      ) as HTMLElement;
      expect(inProgressGroup).toBeTruthy();
      expect(inProgressGroup.textContent).toContain('Em andamento');
      expect(
        inProgressGroup.querySelector('[data-testid="ride-card-in-progress"]'),
      ).toBeTruthy();

      const completeBtn = inProgressGroup.querySelector(
        '[data-testid="complete-ride-btn"]',
      ) as HTMLButtonElement;
      expect(completeBtn).toBeTruthy();
      expect(completeBtn.textContent).toContain('Finalizar Carona');
      expect(fixture.nativeElement.querySelector('[data-testid="start-ride-btn"]')).toBeNull();

      // Garante que a seção Em andamento aparece no topo antes de Abertas
      const sections = Array.from(
        fixture.nativeElement.querySelectorAll('section[data-testid^="group-"]'),
      ) as HTMLElement[];
      expect(sections[0].getAttribute('data-testid')).toBe('group-in-progress');
    });

    it('finaliza carona in_progress e move card para seção Concluídas (CA8, CA13)', async () => {
      const inProgressRide = makeRide('ride-prog-1', { status: 'in_progress' });
      const completedRide = makeRide('ride-prog-1', { status: 'completed' });
      myRidesSignal.set([inProgressRide]);
      inProgressRidesSignal.set([inProgressRide]);
      completedRidesSignal.set([]);
      loadMyRidesMock.mockResolvedValue([inProgressRide]);

      let resolveComplete!: (value: Ride) => void;
      completeRideMock.mockImplementation(
        () =>
          new Promise<Ride>((resolve) => {
            resolveComplete = resolve;
          }),
      );

      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      const completeBtn = fixture.nativeElement.querySelector(
        '[data-testid="complete-ride-btn"]',
      ) as HTMLButtonElement;
      completeBtn.click();
      fixture.detectChanges();

      expect(completeBtn.disabled).toBe(true);
      expect(completeBtn.textContent).toContain('Finalizando...');
      completeBtn.click();
      expect(completeRideMock).toHaveBeenCalledTimes(1);
      expect(completeRideMock).toHaveBeenCalledWith('ride-prog-1');

      myRidesSignal.set([completedRide]);
      inProgressRidesSignal.set([]);
      completedRidesSignal.set([completedRide]);
      resolveComplete(completedRide);

      await fixture.whenStable();
      fixture.detectChanges();

      expect(fixture.nativeElement.querySelector('[data-testid="group-in-progress"]')).toBeNull();
      const completedCards = fixture.nativeElement.querySelectorAll(
        '[data-testid="group-completed"] [data-testid="ride-card-completed"]',
      );
      expect(completedCards.length).toBe(1);
      expect(completedCards[0].textContent).toContain('Concluída');
    });

    it('preserva estado anterior e exibe erro em falha de rede ao validar PIN, iniciar ou finalizar carona (CA13)', async () => {
      const openRide = makeRide('ride-err-1', { status: 'open' });
      myRidesSignal.set([openRide]);
      openRidesSignal.set([openRide]);
      loadMyRidesMock.mockResolvedValue([openRide]);

      const validatedReq = makeDriverRequest('req-acc-err', {
        ride_id: 'ride-err-1',
        status: 'accepted',
        validated_at: '2026-12-03T15:00:00.000Z',
      });
      driverRequestsByRideSignal.set({ 'ride-err-1': [validatedReq] });
      startRideMock.mockRejectedValue(
        new Error('Não foi possível iniciar a carona. Tente novamente.'),
      );

      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      const startBtn = fixture.nativeElement.querySelector(
        '[data-testid="start-ride-btn"]',
      ) as HTMLButtonElement;
      startBtn.click();
      await fixture.whenStable();
      fixture.detectChanges();

      const errorAlert = fixture.nativeElement.querySelector(
        '[data-testid="driver-action-error"]',
      ) as HTMLElement;
      expect(errorAlert).toBeTruthy();
      expect(errorAlert.textContent).toContain(
        'Não foi possível iniciar a carona. Tente novamente.',
      );
      expect(startBtn.disabled).toBe(false);
      expect(
        fixture.nativeElement.querySelectorAll(
          '[data-testid="group-open"] [data-testid="ride-card-open"]',
        ).length,
      ).toBe(1);

      // Em SessionExpiredError, não exibe erro falso na tela
      startRideMock.mockRejectedValueOnce(new SessionExpiredError());
      startBtn.click();
      await fixture.whenStable();
      fixture.detectChanges();
      expect(
        fixture.nativeElement.querySelector('[data-testid="driver-action-error"]'),
      ).toBeNull();
    });
  });

  describe('Aba Como passageiro — andamento, concluídas e histórico (US05 Tarefa 8)', () => {
    it('exibe Reserva Confirmada com Cancelar Reserva para accepted sem validated_at em carona open e Em andamento sem cancelar quando validated_at ou in_progress (CA2, CA5, CA7)', async () => {
      const openConfirmed = makePassengerRequest('req-open-confirmed', {
        status: 'accepted',
        pin_code: '1122',
        validated_at: null,
        ride: makeRide('ride-open-1', {
          origin: 'Campus Centro',
          destination: 'Batel',
          status: 'open',
        }),
      });
      const boardedOpen = makePassengerRequest('req-boarded-open', {
        status: 'accepted',
        pin_code: '3344',
        validated_at: '2026-12-03T14:00:00.000Z',
        ride: makeRide('ride-open-2', {
          origin: 'Campus Ecoville',
          destination: 'Água Verde',
          status: 'open',
        }),
      });
      const inProgressRideReq = makePassengerRequest('req-in-progress', {
        status: 'accepted',
        pin_code: '5566',
        validated_at: null,
        ride: makeRide('ride-prog-1', {
          origin: 'Neoville',
          destination: 'Centro',
          status: 'in_progress',
        }),
      });

      passengerRequestsSignal.set([openConfirmed, boardedOpen, inProgressRideReq]);

      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      (
        fixture.nativeElement.querySelector('[data-testid="tab-passenger"]') as HTMLButtonElement
      ).click();
      fixture.detectChanges();

      const activeGroup = fixture.nativeElement.querySelector(
        '[data-testid="passenger-group-active"]',
      ) as HTMLElement;
      expect(activeGroup).toBeTruthy();

      const openCard = activeGroup.querySelector(
        '[data-testid="passenger-request-card-req-open-confirmed"]',
      ) as HTMLElement;
      expect(openCard).toBeTruthy();
      expect(openCard.textContent).toContain('Reserva Confirmada');
      expect(openCard.querySelector('[data-testid="cancel-accepted-request-btn"]')).toBeTruthy();

      const boardedCard = activeGroup.querySelector(
        '[data-testid="passenger-request-card-req-boarded-open"]',
      ) as HTMLElement;
      expect(boardedCard).toBeTruthy();
      expect(boardedCard.textContent).toContain('Em andamento');
      expect(boardedCard.querySelector('[data-testid="cancel-accepted-request-btn"]')).toBeNull();

      const inProgressCard = activeGroup.querySelector(
        '[data-testid="passenger-request-card-req-in-progress"]',
      ) as HTMLElement;
      expect(inProgressCard).toBeTruthy();
      expect(inProgressCard.textContent).toContain('Em andamento');
      expect(
        inProgressCard.querySelector('[data-testid="cancel-accepted-request-btn"]'),
      ).toBeNull();
    });

    it('move carona completed para seção Concluídas na aba Como passageiro sem PIN e sem botão de cancelar (CA8)', async () => {
      const completedReq = makePassengerRequest('req-completed', {
        status: 'accepted',
        pin_code: '7788',
        validated_at: '2026-12-03T14:00:00.000Z',
        ride: makeRide('ride-completed-1', {
          origin: 'UTFPR Sede',
          destination: 'Rodoviária',
          status: 'completed',
        }),
      });

      passengerRequestsSignal.set([completedReq]);

      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      (
        fixture.nativeElement.querySelector('[data-testid="tab-passenger"]') as HTMLButtonElement
      ).click();
      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector('[data-testid="passenger-group-active"]'),
      ).toBeNull();

      const completedGroup = fixture.nativeElement.querySelector(
        '[data-testid="passenger-group-completed"]',
      ) as HTMLElement;
      expect(completedGroup).toBeTruthy();
      expect(completedGroup.textContent).toContain('Concluídas');

      const completedCard = completedGroup.querySelector(
        '[data-testid="passenger-request-card-req-completed"]',
      ) as HTMLElement;
      expect(completedCard).toBeTruthy();
      expect(completedCard.textContent).toContain('Concluída');
      expect(completedCard.querySelector('[data-testid="boarding-pin-code"]')).toBeNull();
      expect(completedCard.querySelector('[data-testid="cancel-accepted-request-btn"]')).toBeNull();
      expect(completedCard.querySelector('button')).toBeNull();
    });

    it('agrupa solicitações rejected, expired, cancelled e accepted com carona cancelled na seção Histórico (CA2, CA10)', async () => {
      const rejectedReq = makePassengerRequest('req-hist-rejected', {
        status: 'rejected',
        ride: makeRide('ride-h1', { origin: 'Origem 1', destination: 'Destino 1' }),
      });
      const expiredReq = makePassengerRequest('req-hist-expired', {
        status: 'expired',
        ride: makeRide('ride-h2', { origin: 'Origem 2', destination: 'Destino 2' }),
      });
      const cancelledReq = makePassengerRequest('req-hist-cancelled', {
        status: 'cancelled',
        ride: makeRide('ride-h3', { origin: 'Origem 3', destination: 'Destino 3' }),
      });
      const rideCancelledReq = makePassengerRequest('req-hist-ride-cancelled', {
        status: 'accepted',
        pin_code: '9900',
        ride: makeRide('ride-h4', {
          origin: 'Origem 4',
          destination: 'Destino 4',
          status: 'cancelled',
        }),
      });

      passengerRequestsSignal.set([rejectedReq, expiredReq, cancelledReq, rideCancelledReq]);

      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      (
        fixture.nativeElement.querySelector('[data-testid="tab-passenger"]') as HTMLButtonElement
      ).click();
      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector('[data-testid="passenger-group-active"]'),
      ).toBeNull();

      const historyGroup = fixture.nativeElement.querySelector(
        '[data-testid="passenger-group-history"]',
      ) as HTMLElement;
      expect(historyGroup).toBeTruthy();
      expect(historyGroup.textContent).toContain('Histórico');

      const rejCard = historyGroup.querySelector(
        '[data-testid="passenger-request-card-req-hist-rejected"]',
      ) as HTMLElement;
      expect(rejCard.textContent).toContain('Recusada');
      expect(rejCard.querySelector('button')).toBeNull();

      const expCard = historyGroup.querySelector(
        '[data-testid="passenger-request-card-req-hist-expired"]',
      ) as HTMLElement;
      expect(expCard.textContent).toContain('Expirada');
      expect(expCard.querySelector('button')).toBeNull();

      const canCard = historyGroup.querySelector(
        '[data-testid="passenger-request-card-req-hist-cancelled"]',
      ) as HTMLElement;
      expect(canCard.textContent).toContain('Cancelada');
      expect(canCard.querySelector('button')).toBeNull();

      const rideCanCard = historyGroup.querySelector(
        '[data-testid="passenger-request-card-req-hist-ride-cancelled"]',
      ) as HTMLElement;
      expect(rideCanCard.textContent).toContain('Cancelada');
      expect(rideCanCard.querySelector('[data-testid="boarding-pin-code"]')).toBeNull();
      expect(rideCanCard.querySelector('[data-testid="cancel-accepted-request-btn"]')).toBeNull();
    });

    it('recarrega loadPassengerRequests() ao alternar para a aba Como passageiro', async () => {
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      expect(loadPassengerRequestsMock).toHaveBeenCalledTimes(1);

      (
        fixture.nativeElement.querySelector('[data-testid="tab-passenger"]') as HTMLButtonElement
      ).click();
      await fixture.whenStable();
      fixture.detectChanges();

      expect(loadPassengerRequestsMock).toHaveBeenCalledTimes(2);
    });
  });

  describe('Consulta offline (US10 Tarefa 4)', () => {
    it('mantém a listagem de caronas em cache visível se loadMyRides falhar ao perder rede (CA1, CA4)', async () => {
      const openRide = makeRide('ride-cached-driver', {
        origin: 'UTFPR Sede',
        destination: 'Terminal Guadalupe',
        status: 'open',
      });
      myRidesSignal.set([openRide]);
      openRidesSignal.set([openRide]);
      loadMyRidesMock.mockRejectedValue(new Error('Sem conexão'));

      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      const openGroup = fixture.nativeElement.querySelector(
        '[data-testid="group-open"]',
      ) as HTMLElement;
      expect(openGroup).toBeTruthy();
      expect(openGroup.textContent).toContain('UTFPR Sede');
      expect(openGroup.textContent).toContain('Terminal Guadalupe');
    });

    it('mantém a última carona confirmada e o PIN de embarque visíveis na aba Como passageiro após queda de rede (CA1, CA4)', async () => {
      const acceptedReq = makePassengerRequest('req-confirmed-offline', {
        status: 'accepted',
        pin_code: '4829',
        ride: makeRide('ride-conf', {
          origin: 'Campus Ecoville',
          destination: 'Shopping Estação',
          status: 'open',
        }),
      });
      passengerRequestsSignal.set([acceptedReq]);

      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      // Simula perda de rede e falha na tentativa de recarga ao trocar para a aba passageiro
      window.dispatchEvent(new Event('offline'));
      loadPassengerRequestsMock.mockRejectedValue(new Error('Sem conexão'));

      (
        fixture.nativeElement.querySelector('[data-testid="tab-passenger"]') as HTMLButtonElement
      ).click();
      await fixture.whenStable();
      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector('[data-testid="passenger-load-error"]'),
      ).toBeNull();
      const card = fixture.nativeElement.querySelector(
        '[data-testid="passenger-request-card-req-confirmed-offline"]',
      ) as HTMLElement;
      expect(card).toBeTruthy();
      expect(card.textContent).toContain('Reserva Confirmada');
      expect(card.textContent).toContain('Campus Ecoville');
      expect(card.textContent).toContain('Shopping Estação');
      const pin = card.querySelector('[data-testid="boarding-pin-code"]') as HTMLElement;
      expect(pin).toBeTruthy();
      expect(pin.textContent?.trim()).toBe('4829');
    });

    it('exibe listagem em cache, última carona confirmada e PIN ao abrir /rides já offline (CA4)', async () => {
      const cachedRide = makeRide('ride-open-cached', {
        origin: 'Campus Curitiba',
        destination: 'Batel',
        status: 'open',
      });
      const cachedAccepted = makePassengerRequest('req-cached-accepted', {
        status: 'accepted',
        pin_code: '7391',
        ride: makeRide('ride-a-cached', {
          origin: 'UTFPR Neoville',
          destination: 'Centro',
          status: 'open',
        }),
      });

      loadMyRidesMock.mockImplementation(async () => {
        myRidesSignal.set([cachedRide]);
        openRidesSignal.set([cachedRide]);
        return [cachedRide];
      });
      loadPassengerRequestsMock.mockImplementation(async () => {
        passengerRequestsSignal.set([cachedAccepted]);
        return [cachedAccepted];
      });

      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      expect(fixture.nativeElement.textContent).toContain('Campus Curitiba');

      (
        fixture.nativeElement.querySelector('[data-testid="tab-passenger"]') as HTMLButtonElement
      ).click();
      await fixture.whenStable();
      fixture.detectChanges();

      const card = fixture.nativeElement.querySelector(
        '[data-testid="passenger-request-card-req-cached-accepted"]',
      ) as HTMLElement;
      expect(card).toBeTruthy();
      expect(card.textContent).toContain('UTFPR Neoville');
      expect(
        card.querySelector('[data-testid="boarding-pin-code"]')?.textContent?.trim(),
      ).toBe('7391');
    });

    it('desabilita ações do motorista e do passageiro com aviso visível offline e reabilita ao voltar online (CA2, CA3)', async () => {
      const openRide = makeRide('ride-open-1', { status: 'open' });
      const inProgressRide = makeRide('ride-prog-1', { status: 'in_progress' });
      const pendingReq = makeDriverRequest('req-pending-1', {
        ride_id: 'ride-open-1',
        status: 'pending',
      });
      const acceptedReq = makeDriverRequest('req-accepted-1', {
        ride_id: 'ride-open-1',
        status: 'accepted',
        validated_at: undefined,
      });
      const validatedReq = makeDriverRequest('req-validated-1', {
        ride_id: 'ride-open-1',
        status: 'accepted',
        validated_at: '2026-01-01T10:00:00.000Z',
      });
      const passengerPending = makePassengerRequest('pass-pending-1', {
        status: 'pending',
      });

      myRidesSignal.set([openRide, inProgressRide]);
      openRidesSignal.set([openRide]);
      inProgressRidesSignal.set([inProgressRide]);
      driverRequestsByRideSignal.set({
        'ride-open-1': [pendingReq, acceptedReq, validatedReq],
      });
      passengerRequestsSignal.set([passengerPending]);

      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      const pinInput = fixture.nativeElement.querySelector(
        '[data-testid="boarding-pin-input-req-accepted-1"]',
      ) as HTMLInputElement;
      pinInput.value = '1234';
      pinInput.dispatchEvent(new Event('input'));
      fixture.detectChanges();

      const acceptBtn = fixture.nativeElement.querySelector(
        '[data-testid="accept-request-btn"]',
      ) as HTMLButtonElement;
      const rejectBtn = fixture.nativeElement.querySelector(
        '[data-testid="reject-request-btn"]',
      ) as HTMLButtonElement;
      const validatePinBtn = fixture.nativeElement.querySelector(
        '[data-testid="validate-pin-btn-req-accepted-1"]',
      ) as HTMLButtonElement;
      const startBtn = fixture.nativeElement.querySelector(
        '[data-testid="start-ride-btn"]',
      ) as HTMLButtonElement;
      const cancelRideBtn = fixture.nativeElement.querySelector(
        '[data-testid="cancel-ride-btn"]',
      ) as HTMLButtonElement;
      const completeBtn = fixture.nativeElement.querySelector(
        '[data-testid="complete-ride-btn"]',
      ) as HTMLButtonElement;

      expect(acceptBtn.disabled).toBe(false);
      expect(rejectBtn.disabled).toBe(false);
      expect(validatePinBtn.disabled).toBe(false);
      expect(startBtn.disabled).toBe(false);
      expect(cancelRideBtn.disabled).toBe(false);
      expect(completeBtn.disabled).toBe(false);

      Object.defineProperty(window.navigator, 'onLine', { configurable: true, value: false });
      window.dispatchEvent(new Event('offline'));
      fixture.detectChanges();

      expect(acceptBtn.disabled).toBe(true);
      expect(rejectBtn.disabled).toBe(true);
      expect(validatePinBtn.disabled).toBe(true);
      expect(startBtn.disabled).toBe(true);
      expect(cancelRideBtn.disabled).toBe(true);
      expect(completeBtn.disabled).toBe(true);

      const driverNotice = fixture.nativeElement.querySelector(
        '[data-testid="offline-notice"]',
      ) as HTMLElement | null;
      expect(driverNotice).not.toBeNull();
      expect(driverNotice?.textContent).toContain('Ação indisponível sem conexão com a internet.');

      // Retorno antecipado nos métodos caso sejam chamados diretamente offline
      await fixture.componentInstance.acceptRequest(pendingReq, openRide);
      await fixture.componentInstance.rejectRequest(pendingReq, openRide);
      await fixture.componentInstance.validatePin(acceptedReq, openRide);
      await fixture.componentInstance.startRide(openRide);
      await fixture.componentInstance.completeRide(inProgressRide);
      await fixture.componentInstance.requestCancel(openRide);
      expect(acceptRequestMock).not.toHaveBeenCalled();
      expect(rejectRequestMock).not.toHaveBeenCalled();
      expect(validateBoardingPinMock).not.toHaveBeenCalled();
      expect(startRideMock).not.toHaveBeenCalled();
      expect(completeRideMock).not.toHaveBeenCalled();
      expect(countAffectedPassengersMock).not.toHaveBeenCalled();

      // Verifica aba passageiro offline
      (
        fixture.nativeElement.querySelector('[data-testid="tab-passenger"]') as HTMLButtonElement
      ).click();
      fixture.detectChanges();

      const cancelPendingBtn = fixture.nativeElement.querySelector(
        '[data-testid="cancel-pending-request-btn"]',
      ) as HTMLButtonElement;
      expect(cancelPendingBtn.disabled).toBe(true);
      expect(
        fixture.nativeElement.querySelector('[data-testid="offline-notice"]'),
      ).not.toBeNull();

      await fixture.componentInstance.cancelPendingRequest(passengerPending);
      expect(cancelRequestMock).not.toHaveBeenCalled();

      // Volta online e verifica reabilitação
      Object.defineProperty(window.navigator, 'onLine', { configurable: true, value: true });
      window.dispatchEvent(new Event('online'));
      fixture.detectChanges();

      expect(cancelPendingBtn.disabled).toBe(false);
      expect(fixture.nativeElement.querySelector('[data-testid="offline-notice"]')).toBeNull();

      (
        fixture.nativeElement.querySelector('[data-testid="tab-driver"]') as HTMLButtonElement
      ).click();
      fixture.detectChanges();

      expect(
        (
          fixture.nativeElement.querySelector(
            '[data-testid="accept-request-btn"]',
          ) as HTMLButtonElement
        ).disabled,
      ).toBe(false);
      expect(
        (
          fixture.nativeElement.querySelector(
            '[data-testid="start-ride-btn"]',
          ) as HTMLButtonElement
        ).disabled,
      ).toBe(false);
      expect(
        (
          fixture.nativeElement.querySelector(
            '[data-testid="complete-ride-btn"]',
          ) as HTMLButtonElement
        ).disabled,
      ).toBe(false);
    });

    it('sai de loading, preserva PIN digitado e exibe erro de conexão quando a rede cai ao validar PIN (CA5)', async () => {
      const openRide = makeRide('ride-open-pin', { status: 'open' });
      const acceptedReq = makeDriverRequest('req-accepted-pin', {
        ride_id: 'ride-open-pin',
        status: 'accepted',
        validated_at: undefined,
      });

      myRidesSignal.set([openRide]);
      openRidesSignal.set([openRide]);
      driverRequestsByRideSignal.set({ 'ride-open-pin': [acceptedReq] });

      let rejectValidate!: (reason?: unknown) => void;
      validateBoardingPinMock.mockImplementationOnce(
        () =>
          new Promise((_resolve, reject) => {
            rejectValidate = reject;
          }),
      );

      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      const pinInput = fixture.nativeElement.querySelector(
        '[data-testid="boarding-pin-input-req-accepted-pin"]',
      ) as HTMLInputElement;
      pinInput.value = '4829';
      pinInput.dispatchEvent(new Event('input'));
      fixture.detectChanges();

      const validateBtn = fixture.nativeElement.querySelector(
        '[data-testid="validate-pin-btn-req-accepted-pin"]',
      ) as HTMLButtonElement;
      validateBtn.click();
      fixture.detectChanges();

      expect(validateBtn.disabled).toBe(true);
      expect(validateBtn.textContent).toContain('Validando...');

      rejectValidate(new TypeError('Failed to fetch'));
      await fixture.whenStable();
      fixture.detectChanges();

      expect(validateBtn.disabled).toBe(false);
      expect(validateBtn.textContent).toContain('Validar PIN');
      expect(pinInput.value).toBe('4829');
      const errorAlert = fixture.nativeElement.querySelector(
        '[data-testid="driver-action-error"]',
      ) as HTMLElement | null;
      expect(errorAlert?.textContent).toContain(
        'Não foi possível concluir a operação por falta de conexão com a internet.',
      );
    });
  });
});
