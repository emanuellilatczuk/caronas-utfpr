import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, RouterLink } from '@angular/router';
import { By } from '@angular/platform-browser';
import { vi } from 'vitest';
import { Ride } from '../../../../core/models/ride.model';
import { RideService, SessionExpiredError } from '../../../../core/services/ride.service';
import { MyRidesComponent } from './my-rides.component';

describe('MyRidesComponent', () => {
  let fixture: ComponentFixture<MyRidesComponent>;
  let myRidesSignal: ReturnType<typeof signal<Ride[]>>;
  let openRidesSignal: ReturnType<typeof signal<Ride[]>>;
  let completedRidesSignal: ReturnType<typeof signal<Ride[]>>;
  let cancelledRidesSignal: ReturnType<typeof signal<Ride[]>>;
  let loadMyRidesMock: ReturnType<typeof vi.fn>;
  let countAffectedPassengersMock: ReturnType<typeof vi.fn>;
  let cancelRideMock: ReturnType<typeof vi.fn>;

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

  beforeEach(async () => {
    myRidesSignal = signal<Ride[]>([]);
    openRidesSignal = signal<Ride[]>([]);
    completedRidesSignal = signal<Ride[]>([]);
    cancelledRidesSignal = signal<Ride[]>([]);
    loadMyRidesMock = vi.fn().mockResolvedValue([]);
    countAffectedPassengersMock = vi.fn().mockResolvedValue(0);
    cancelRideMock = vi.fn().mockResolvedValue(undefined);

    await TestBed.configureTestingModule({
      imports: [MyRidesComponent],
      providers: [
        provideRouter([]),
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
    expect(openGroup.textContent).toContain('Entrada principal');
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

  it('exibe aba Como motorista ativa por padrão e placeholder na aba Como passageiro', async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const passengerTab = fixture.nativeElement.querySelector(
      '[data-testid="tab-passenger"]',
    ) as HTMLButtonElement;
    expect(passengerTab).toBeTruthy();

    passengerTab.click();
    fixture.detectChanges();

    const passengerPlaceholder = fixture.nativeElement.querySelector(
      '[data-testid="passenger-placeholder"]',
    ) as HTMLElement;
    expect(passengerPlaceholder).toBeTruthy();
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
});
