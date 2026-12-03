import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, RouterLink } from '@angular/router';
import { By } from '@angular/platform-browser';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { PassengerRideRequest } from '../../../../core/models/ride-request.model';
import { Ride } from '../../../../core/models/ride.model';
import { RideRequestService } from '../../../../core/services/ride-request.service';
import { RideService, SessionExpiredError } from '../../../../core/services/ride.service';
import { MyRidesComponent } from './my-rides.component';

describe('MyRidesComponent', () => {
  let fixture: ComponentFixture<MyRidesComponent>;
  let myRidesSignal: ReturnType<typeof signal<Ride[]>>;
  let openRidesSignal: ReturnType<typeof signal<Ride[]>>;
  let completedRidesSignal: ReturnType<typeof signal<Ride[]>>;
  let cancelledRidesSignal: ReturnType<typeof signal<Ride[]>>;
  let passengerRequestsSignal: ReturnType<typeof signal<PassengerRideRequest[]>>;
  let loadMyRidesMock: ReturnType<typeof vi.fn>;
  let countAffectedPassengersMock: ReturnType<typeof vi.fn>;
  let cancelRideMock: ReturnType<typeof vi.fn>;
  let loadPassengerRequestsMock: ReturnType<typeof vi.fn>;
  let cancelRequestMock: ReturnType<typeof vi.fn>;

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

  beforeEach(async () => {
    myRidesSignal = signal<Ride[]>([]);
    openRidesSignal = signal<Ride[]>([]);
    completedRidesSignal = signal<Ride[]>([]);
    cancelledRidesSignal = signal<Ride[]>([]);
    passengerRequestsSignal = signal<PassengerRideRequest[]>([]);
    loadMyRidesMock = vi.fn().mockResolvedValue([]);
    countAffectedPassengersMock = vi.fn().mockResolvedValue(0);
    cancelRideMock = vi.fn().mockResolvedValue(undefined);
    loadPassengerRequestsMock = vi.fn().mockResolvedValue([]);
    cancelRequestMock = vi.fn().mockResolvedValue(undefined);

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
            completedRides: completedRidesSignal.asReadonly(),
            cancelledRides: cancelledRidesSignal.asReadonly(),
            loadMyRides: loadMyRidesMock,
            countAffectedPassengers: countAffectedPassengersMock,
            cancelRide: cancelRideMock,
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
              completedRides: completedRidesSignal.asReadonly(),
              cancelledRides: cancelledRidesSignal.asReadonly(),
              loadMyRides: loadMyRidesMock,
              countAffectedPassengers: countAffectedPassengersMock,
              cancelRide: cancelRideMock,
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
});
