import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { vi } from 'vitest';
import { appConfig } from '../../../../app.config';
import { VehicleWithLock } from '../../../../core/models/vehicle.model';
import { AuthService } from '../../../../core/services/auth.service';
import { OFFLINE_ACTION_ERROR_MESSAGE } from '../../../../core/services/network-status.service';
import { ACTIVE_RIDES_LOCK_MESSAGE, VehicleService } from '../../../../core/services/vehicle.service';
import { normalizePlate } from '../../../../core/validators/vehicle.validators';
import { VehiclesComponent } from './vehicles.component';

describe('VehiclesComponent', () => {
  let fixture: ComponentFixture<VehiclesComponent>;
  let vehiclesSignal: ReturnType<typeof signal<VehicleWithLock[]>>;
  let getVehiclesMock: ReturnType<typeof vi.fn>;
  let createVehicleMock: ReturnType<typeof vi.fn>;
  let updateVehicleMock: ReturnType<typeof vi.fn>;
  let deleteVehicleMock: ReturnType<typeof vi.fn>;
  let isAuthenticatedSignal: ReturnType<typeof signal<boolean>>;

  const mockVehicles: VehicleWithLock[] = [
    {
      id: 'veh-1',
      user_id: 'user-1',
      brand_model: 'Fiat Uno',
      color: 'Branco',
      plate: 'ABC1D23',
      seats: 4,
      created_at: '2026-01-01T00:00:00.000Z',
      hasActiveRides: false,
    },
    {
      id: 'veh-2',
      user_id: 'user-1',
      brand_model: 'Honda Civic',
      color: 'Prata',
      plate: 'XYZ9876',
      seats: 3,
      created_at: '2026-01-02T00:00:00.000Z',
      hasActiveRides: true,
    },
  ];

  beforeEach(async () => {
    vehiclesSignal = signal<VehicleWithLock[]>([]);
    isAuthenticatedSignal = signal<boolean>(true);
    getVehiclesMock = vi.fn().mockImplementation(async () => {
      return vehiclesSignal();
    });
    createVehicleMock = vi.fn().mockImplementation(async (dto) => {
      const created: VehicleWithLock = {
        id: `veh-${vehiclesSignal().length + 1}`,
        user_id: 'user-1',
        brand_model: dto.brand_model,
        color: dto.color,
        plate: normalizePlate(dto.plate),
        seats: dto.seats,
        created_at: '2026-01-03T00:00:00.000Z',
        hasActiveRides: false,
      };
      vehiclesSignal.update((list) => [...list, created]);
      return created;
    });
    updateVehicleMock = vi.fn().mockImplementation(async (id, changes) => {
      let updatedVehicle: VehicleWithLock | undefined;
      vehiclesSignal.update((list) =>
        list.map((vehicle) => {
          if (vehicle.id !== id) {
            return vehicle;
          }
          const next: VehicleWithLock = {
            ...vehicle,
            ...changes,
            plate: changes.plate ? normalizePlate(changes.plate) : vehicle.plate,
          };
          updatedVehicle = next;
          return next;
        }),
      );
      return updatedVehicle!;
    });
    deleteVehicleMock = vi.fn().mockImplementation(async (id: string) => {
      vehiclesSignal.update((list) => list.filter((vehicle) => vehicle.id !== id));
    });

    await TestBed.configureTestingModule({
      imports: [VehiclesComponent],
      providers: [
        ...appConfig.providers,
        {
          provide: AuthService,
          useValue: {
            currentUser: signal({
              id: 'user-1',
              name: 'Maria da Silva',
              email: 'maria@utfpr.edu.br',
              gender: 'female',
              created_at: '2026-01-01',
            }),
            isAuthenticated: isAuthenticatedSignal,
            ensureSessionRestored: vi.fn().mockResolvedValue(undefined),
          },
        },
        {
          provide: VehicleService,
          useValue: {
            vehicles: vehiclesSignal.asReadonly(),
            getVehicles: getVehiclesMock,
            createVehicle: createVehicleMock,
            updateVehicle: updateVehicleMock,
            deleteVehicle: deleteVehicleMock,
          },
        },
      ],
    }).compileComponents();
  });

  it('exibe o título "Cadastrar Veículo", link de voltar para /profile e a seção "Meus Veículos"', async () => {
    fixture = TestBed.createComponent(VehiclesComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const heading = fixture.nativeElement.querySelector('h1') as HTMLElement;
    const sectionHeading = fixture.nativeElement.querySelector(
      '[data-testid="vehicles-list-title"]',
    ) as HTMLElement;
    const backLink = fixture.nativeElement.querySelector(
      '[data-testid="back-to-profile"]',
    ) as HTMLAnchorElement;

    expect(heading?.textContent).toContain('Cadastrar Veículo');
    expect(sectionHeading?.textContent).toContain('Meus Veículos');
    expect(backLink).toBeTruthy();
    expect(backLink.getAttribute('href')).toBe('/profile');
  });

  it('exibe a lista completa de veículos com marca e modelo, cor, placa e vagas disponíveis na seção "Meus Veículos" (CA2)', async () => {
    vehiclesSignal.set(mockVehicles);

    fixture = TestBed.createComponent(VehiclesComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const cards = fixture.nativeElement.querySelectorAll(
      '[data-testid="vehicle-card"]',
    ) as NodeListOf<HTMLElement>;

    expect(getVehiclesMock).toHaveBeenCalledTimes(1);
    expect(cards.length).toBe(2);

    expect(cards[0].textContent).toContain('Fiat Uno');
    expect(cards[0].textContent).toContain('Branco');
    expect(cards[0].textContent).toContain('ABC1D23');
    expect(cards[0].textContent).toContain('4');

    expect(cards[1].textContent).toContain('Honda Civic');
    expect(cards[1].textContent).toContain('Prata');
    expect(cards[1].textContent).toContain('XYZ9876');
    expect(cards[1].textContent).toContain('3');

    expect(fixture.nativeElement.querySelector('[data-testid="vehicles-empty"]')).toBeNull();
  });

  it('exibe estado vazio com aviso amigável e sem botão de ação adicional quando não há veículos cadastrados (CA2)', async () => {
    vehiclesSignal.set([]);

    fixture = TestBed.createComponent(VehiclesComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const emptyState = fixture.nativeElement.querySelector(
      '[data-testid="vehicles-empty"]',
    ) as HTMLElement;

    expect(emptyState).toBeTruthy();
    expect(emptyState.textContent).toContain('Você ainda não possui veículos cadastrados');
    expect(emptyState.querySelector('button')).toBeNull();
    expect(emptyState.querySelector('a')).toBeNull();
  });

  it('exibe mensagem de erro amigável quando falha ao carregar os veículos', async () => {
    getVehiclesMock.mockRejectedValueOnce(new Error('Falha de rede'));

    fixture = TestBed.createComponent(VehiclesComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const errorEl = fixture.nativeElement.querySelector(
      '[data-testid="vehicles-error"]',
    ) as HTMLElement;

    expect(errorEl).toBeTruthy();
    expect(errorEl.textContent?.trim().length).toBeGreaterThan(0);
  });

  it('redireciona para /login quando a sessão expira ao acessar /profile/vehicles (CA10)', async () => {
    isAuthenticatedSignal.set(false);

    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/profile/vehicles');
    await harness.fixture.whenStable();

    expect(TestBed.inject(Router).url).toBe('/login?returnUrl=%2Fprofile%2Fvehicles');
  });

  function setInputValue(selector: string, value: string): HTMLInputElement {
    const input = fixture.nativeElement.querySelector(selector) as HTMLInputElement;
    input.value = value;
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('blur'));
    return input;
  }

  it('cadastra um veículo válido normalizando a placa, atualiza "Meus Veículos" e limpa o formulário (CA1)', async () => {
    vehiclesSignal.set([]);

    fixture = TestBed.createComponent(VehiclesComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    setInputValue('#brand_model', 'Volkswagen Gol');
    setInputValue('#color', 'Preto');
    setInputValue('#plate', 'abc-1d23');
    setInputValue('#seats', '4');
    fixture.detectChanges();

    const submitBtn = fixture.nativeElement.querySelector(
      '[data-testid="vehicle-submit"]',
    ) as HTMLButtonElement;
    expect(submitBtn.disabled).toBe(false);

    submitBtn.click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(createVehicleMock).toHaveBeenCalledWith({
      brand_model: 'Volkswagen Gol',
      color: 'Preto',
      plate: 'ABC1D23',
      seats: 4,
    });

    const cards = fixture.nativeElement.querySelectorAll(
      '[data-testid="vehicle-card"]',
    ) as NodeListOf<HTMLElement>;
    expect(cards.length).toBe(1);
    expect(cards[0].textContent).toContain('Volkswagen Gol');
    expect(cards[0].textContent).toContain('ABC1D23');

    const brandInput = fixture.nativeElement.querySelector('#brand_model') as HTMLInputElement;
    expect(brandInput.value).toBe('');
  });

  it('bloqueia envio e destaca campos obrigatórios omitidos ou vagas fora de 1 a 6 (CA7)', async () => {
    fixture = TestBed.createComponent(VehiclesComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const submitBtn = fixture.nativeElement.querySelector(
      '[data-testid="vehicle-submit"]',
    ) as HTMLButtonElement;
    expect(submitBtn.disabled).toBe(true);

    const form = fixture.nativeElement.querySelector('[data-testid="vehicle-form"]') as HTMLFormElement;
    form.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(createVehicleMock).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('[data-testid="error-brand-model"]')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('[data-testid="error-color"]')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('[data-testid="error-plate"]')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('[data-testid="error-seats"]')).toBeTruthy();

    setInputValue('#brand_model', 'Fiat Argo');
    setInputValue('#color', 'Vermelho');
    setInputValue('#plate', 'ABC1234');
    setInputValue('#seats', '0');
    fixture.detectChanges();

    expect(submitBtn.disabled).toBe(true);
    expect(fixture.nativeElement.querySelector('[data-testid="error-seats"]')).toBeTruthy();

    setInputValue('#seats', '7');
    fixture.detectChanges();

    expect(submitBtn.disabled).toBe(true);
    expect(fixture.nativeElement.querySelector('[data-testid="error-seats"]')).toBeTruthy();
  });

  it('bloqueia o envio quando marca/modelo ou cor contêm apenas espaços em branco (CA7)', async () => {
    fixture = TestBed.createComponent(VehiclesComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    setInputValue('#brand_model', '   ');
    setInputValue('#color', '   ');
    setInputValue('#plate', 'ABC1D23');
    setInputValue('#seats', '4');
    fixture.detectChanges();

    const submitBtn = fixture.nativeElement.querySelector(
      '[data-testid="vehicle-submit"]',
    ) as HTMLButtonElement;
    expect(submitBtn.disabled).toBe(true);

    const form = fixture.nativeElement.querySelector('[data-testid="vehicle-form"]') as HTMLFormElement;
    form.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(createVehicleMock).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('[data-testid="error-brand-model"]')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('[data-testid="error-color"]')).toBeTruthy();
  });

  it('bloqueia o envio e exibe "Formato de placa inválido" para placa fora dos padrões válidos (CA5)', async () => {
    fixture = TestBed.createComponent(VehiclesComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    setInputValue('#brand_model', 'Chevrolet Onix');
    setInputValue('#color', 'Azul');
    setInputValue('#plate', '12AB');
    setInputValue('#seats', '4');
    fixture.detectChanges();

    const submitBtn = fixture.nativeElement.querySelector(
      '[data-testid="vehicle-submit"]',
    ) as HTMLButtonElement;
    const plateError = fixture.nativeElement.querySelector(
      '[data-testid="error-plate"]',
    ) as HTMLElement;

    expect(submitBtn.disabled).toBe(true);
    expect(plateError?.textContent).toContain('Formato de placa inválido');
    expect(createVehicleMock).not.toHaveBeenCalled();
  });

  it('bloqueia o salvamento e exibe "Esta placa já está cadastrada" quando a placa já existe (CA6)', async () => {
    createVehicleMock.mockRejectedValueOnce(new Error('Esta placa já está cadastrada'));

    fixture = TestBed.createComponent(VehiclesComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    setInputValue('#brand_model', 'Fiat Mobi');
    setInputValue('#color', 'Branco');
    setInputValue('#plate', 'ABC1D23');
    setInputValue('#seats', '4');
    fixture.detectChanges();

    const submitBtn = fixture.nativeElement.querySelector(
      '[data-testid="vehicle-submit"]',
    ) as HTMLButtonElement;
    submitBtn.click();
    await fixture.whenStable();
    fixture.detectChanges();

    const formError = fixture.nativeElement.querySelector(
      '[data-testid="form-error"]',
    ) as HTMLElement;
    expect(formError?.textContent).toContain('Esta placa já está cadastrada');

    const plateInput = fixture.nativeElement.querySelector('#plate') as HTMLInputElement;
    expect(plateInput.value).toBe('ABC1D23');
  });

  it('preserva os dados preenchidos no formulário e exibe mensagem amigável em falha de API (CA9)', async () => {
    createVehicleMock.mockRejectedValueOnce(new Error('Network failure'));

    fixture = TestBed.createComponent(VehiclesComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    setInputValue('#brand_model', 'Renault Sandero');
    setInputValue('#color', 'Cinza');
    setInputValue('#plate', 'DEF5678');
    setInputValue('#seats', '5');
    fixture.detectChanges();

    const submitBtn = fixture.nativeElement.querySelector(
      '[data-testid="vehicle-submit"]',
    ) as HTMLButtonElement;
    submitBtn.click();
    await fixture.whenStable();
    fixture.detectChanges();

    const formError = fixture.nativeElement.querySelector(
      '[data-testid="form-error"]',
    ) as HTMLElement;
    expect(formError).toBeTruthy();
    expect(formError.textContent?.trim().length).toBeGreaterThan(0);

    expect((fixture.nativeElement.querySelector('#brand_model') as HTMLInputElement).value).toBe(
      'Renault Sandero',
    );
    expect((fixture.nativeElement.querySelector('#color') as HTMLInputElement).value).toBe('Cinza');
    expect((fixture.nativeElement.querySelector('#plate') as HTMLInputElement).value).toBe(
      'DEF5678',
    );
    expect((fixture.nativeElement.querySelector('#seats') as HTMLInputElement).value).toBe('5');
  });

  it('descarta o preenchimento ao destruir o componente sem salvar rascunho automático (CA10)', async () => {
    localStorage.clear();

    fixture = TestBed.createComponent(VehiclesComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    setInputValue('#brand_model', 'Hyundai HB20');
    setInputValue('#color', 'Prata');
    setInputValue('#plate', 'GHI9012');
    setInputValue('#seats', '4');
    fixture.detectChanges();

    fixture.destroy();
    expect(localStorage.length).toBe(0);

    const newFixture = TestBed.createComponent(VehiclesComponent);
    newFixture.detectChanges();
    await newFixture.whenStable();
    newFixture.detectChanges();

    expect((newFixture.nativeElement.querySelector('#brand_model') as HTMLInputElement).value).toBe(
      '',
    );
    expect((newFixture.nativeElement.querySelector('#color') as HTMLInputElement).value).toBe('');
    expect((newFixture.nativeElement.querySelector('#plate') as HTMLInputElement).value).toBe('');
    expect((newFixture.nativeElement.querySelector('#seats') as HTMLInputElement).value).toBe('');
  });

  it('preenche o formulário ao editar veículo livre e reflete a atualização na lista com placa normalizada (CA3)', async () => {
    vehiclesSignal.set([mockVehicles[0]]);

    fixture = TestBed.createComponent(VehiclesComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const editBtn = fixture.nativeElement.querySelector(
      '[data-testid="edit-vehicle-btn"]',
    ) as HTMLButtonElement;
    expect(editBtn).toBeTruthy();
    expect(editBtn.disabled).toBe(false);

    editBtn.click();
    fixture.detectChanges();

    expect((fixture.nativeElement.querySelector('#brand_model') as HTMLInputElement).value).toBe(
      'Fiat Uno',
    );
    expect((fixture.nativeElement.querySelector('#color') as HTMLInputElement).value).toBe('Branco');
    expect((fixture.nativeElement.querySelector('#plate') as HTMLInputElement).value).toBe(
      'ABC1D23',
    );
    expect((fixture.nativeElement.querySelector('#seats') as HTMLInputElement).value).toBe('4');

    const submitBtn = fixture.nativeElement.querySelector(
      '[data-testid="vehicle-submit"]',
    ) as HTMLButtonElement;
    expect(submitBtn.textContent).toContain('Salvar alterações');
    expect(fixture.nativeElement.querySelector('[data-testid="cancel-edit"]')).toBeTruthy();

    setInputValue('#brand_model', 'Fiat Palio');
    setInputValue('#color', 'Azul');
    setInputValue('#plate', 'def-4e56');
    setInputValue('#seats', '5');
    fixture.detectChanges();

    submitBtn.click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(updateVehicleMock).toHaveBeenCalledWith('veh-1', {
      brand_model: 'Fiat Palio',
      color: 'Azul',
      plate: 'DEF4E56',
      seats: 5,
    });

    const card = fixture.nativeElement.querySelector('[data-testid="vehicle-card"]') as HTMLElement;
    expect(card.textContent).toContain('Fiat Palio');
    expect(card.textContent).toContain('Azul');
    expect(card.textContent).toContain('DEF4E56');
    expect(card.textContent).toContain('5');
    expect((fixture.nativeElement.querySelector('#brand_model') as HTMLInputElement).value).toBe('');
    expect(fixture.nativeElement.querySelector('[data-testid="cancel-edit"]')).toBeNull();
  });

  it('permite cancelar a edição restaurando o formulário para o modo de cadastro', async () => {
    vehiclesSignal.set([mockVehicles[0]]);

    fixture = TestBed.createComponent(VehiclesComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const editBtn = fixture.nativeElement.querySelector(
      '[data-testid="edit-vehicle-btn"]',
    ) as HTMLButtonElement;
    editBtn.click();
    fixture.detectChanges();

    const cancelBtn = fixture.nativeElement.querySelector(
      '[data-testid="cancel-edit"]',
    ) as HTMLButtonElement;
    cancelBtn.click();
    fixture.detectChanges();

    expect((fixture.nativeElement.querySelector('#brand_model') as HTMLInputElement).value).toBe('');
    expect(
      (fixture.nativeElement.querySelector('[data-testid="vehicle-submit"]') as HTMLButtonElement)
        .textContent,
    ).toContain('Cadastrar veículo');
    expect(fixture.nativeElement.querySelector('[data-testid="cancel-edit"]')).toBeNull();
  });

  it('preserva os dados do formulário e exibe mensagem amigável em falha de API ao editar veículo (CA9)', async () => {
    vehiclesSignal.set([mockVehicles[0]]);
    updateVehicleMock.mockRejectedValueOnce(new Error('Network failure'));

    fixture = TestBed.createComponent(VehiclesComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const editBtn = fixture.nativeElement.querySelector(
      '[data-testid="edit-vehicle-btn"]',
    ) as HTMLButtonElement;
    editBtn.click();
    fixture.detectChanges();

    setInputValue('#brand_model', 'Fiat Cronos');
    fixture.detectChanges();

    const submitBtn = fixture.nativeElement.querySelector(
      '[data-testid="vehicle-submit"]',
    ) as HTMLButtonElement;
    submitBtn.click();
    await fixture.whenStable();
    fixture.detectChanges();

    const formError = fixture.nativeElement.querySelector(
      '[data-testid="form-error"]',
    ) as HTMLElement;
    expect(formError).toBeTruthy();
    expect(formError.textContent?.trim().length).toBeGreaterThan(0);

    expect((fixture.nativeElement.querySelector('#brand_model') as HTMLInputElement).value).toBe(
      'Fiat Cronos',
    );
    expect((fixture.nativeElement.querySelector('#color') as HTMLInputElement).value).toBe('Branco');
    expect((fixture.nativeElement.querySelector('#plate') as HTMLInputElement).value).toBe(
      'ABC1D23',
    );
    expect((fixture.nativeElement.querySelector('#seats') as HTMLInputElement).value).toBe('4');
    expect(fixture.nativeElement.querySelector('[data-testid="cancel-edit"]')).toBeTruthy();
  });

  it('desabilita os botões de editar e excluir e exibe aviso explicativo quando o veículo possui carona ativa (CA8)', async () => {
    vehiclesSignal.set(mockVehicles);

    fixture = TestBed.createComponent(VehiclesComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const cards = fixture.nativeElement.querySelectorAll(
      '[data-testid="vehicle-card"]',
    ) as NodeListOf<HTMLElement>;
    expect(cards.length).toBe(2);

    const freeEditBtn = cards[0].querySelector(
      '[data-testid="edit-vehicle-btn"]',
    ) as HTMLButtonElement;
    const freeDeleteBtn = cards[0].querySelector(
      '[data-testid="delete-vehicle-btn"]',
    ) as HTMLButtonElement;
    const freeWarning = cards[0].querySelector('[data-testid="vehicle-active-rides-warning"]');

    expect(freeEditBtn).toBeTruthy();
    expect(freeEditBtn.disabled).toBe(false);
    expect(freeDeleteBtn).toBeTruthy();
    expect(freeDeleteBtn.disabled).toBe(false);
    expect(freeWarning).toBeNull();

    const lockedEditBtn = cards[1].querySelector(
      '[data-testid="edit-vehicle-btn"]',
    ) as HTMLButtonElement;
    const lockedDeleteBtn = cards[1].querySelector(
      '[data-testid="delete-vehicle-btn"]',
    ) as HTMLButtonElement;
    const lockedWarning = cards[1].querySelector(
      '[data-testid="vehicle-active-rides-warning"]',
    ) as HTMLElement;

    expect(lockedEditBtn).toBeTruthy();
    expect(lockedEditBtn.disabled).toBe(true);
    expect(lockedDeleteBtn).toBeTruthy();
    expect(lockedDeleteBtn.disabled).toBe(true);
    expect(lockedWarning).toBeTruthy();
    expect(lockedWarning.textContent?.toLowerCase()).toContain('carona');
  });

  it('exibe a mensagem de bloqueio por carona ativa ao tentar editar veículo com carona agendada (CA8)', async () => {
    vehiclesSignal.set([mockVehicles[0]]);
    updateVehicleMock.mockRejectedValueOnce(new Error(ACTIVE_RIDES_LOCK_MESSAGE));

    fixture = TestBed.createComponent(VehiclesComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const editBtn = fixture.nativeElement.querySelector(
      '[data-testid="edit-vehicle-btn"]',
    ) as HTMLButtonElement;
    editBtn.click();
    fixture.detectChanges();

    setInputValue('#brand_model', 'Fiat Cronos');
    fixture.detectChanges();

    const submitBtn = fixture.nativeElement.querySelector(
      '[data-testid="vehicle-submit"]',
    ) as HTMLButtonElement;
    submitBtn.click();
    await fixture.whenStable();
    fixture.detectChanges();

    const formError = fixture.nativeElement.querySelector(
      '[data-testid="form-error"]',
    ) as HTMLElement;
    expect(formError?.textContent).toContain(ACTIVE_RIDES_LOCK_MESSAGE);
  });

  it('abre modal de confirmação ao clicar em excluir e mantém o veículo na lista ao cancelar (CA4)', async () => {
    vehiclesSignal.set([mockVehicles[0]]);

    fixture = TestBed.createComponent(VehiclesComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[data-testid="delete-confirm-modal"]')).toBeNull();

    const deleteBtn = fixture.nativeElement.querySelector(
      '[data-testid="delete-vehicle-btn"]',
    ) as HTMLButtonElement;
    deleteBtn.click();
    fixture.detectChanges();

    const modal = fixture.nativeElement.querySelector(
      '[data-testid="delete-confirm-modal"]',
    ) as HTMLElement;
    expect(modal).toBeTruthy();
    expect(modal.textContent).toContain('Fiat Uno');
    expect(modal.textContent).toContain('ABC1D23');

    const cancelBtn = modal.querySelector(
      '[data-testid="cancel-delete-btn"]',
    ) as HTMLButtonElement;
    cancelBtn.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[data-testid="delete-confirm-modal"]')).toBeNull();
    expect(deleteVehicleMock).not.toHaveBeenCalled();

    const cards = fixture.nativeElement.querySelectorAll(
      '[data-testid="vehicle-card"]',
    ) as NodeListOf<HTMLElement>;
    expect(cards.length).toBe(1);
    expect(cards[0].textContent).toContain('Fiat Uno');
  });

  it('remove o veículo permanentemente da lista ao confirmar a exclusão no modal (CA4)', async () => {
    vehiclesSignal.set([...mockVehicles]);

    fixture = TestBed.createComponent(VehiclesComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const deleteButtons = fixture.nativeElement.querySelectorAll(
      '[data-testid="delete-vehicle-btn"]',
    ) as NodeListOf<HTMLButtonElement>;
    deleteButtons[0].click();
    fixture.detectChanges();

    const confirmBtn = fixture.nativeElement.querySelector(
      '[data-testid="confirm-delete-btn"]',
    ) as HTMLButtonElement;
    confirmBtn.click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(deleteVehicleMock).toHaveBeenCalledWith('veh-1');
    expect(fixture.nativeElement.querySelector('[data-testid="delete-confirm-modal"]')).toBeNull();

    const cards = fixture.nativeElement.querySelectorAll(
      '[data-testid="vehicle-card"]',
    ) as NodeListOf<HTMLElement>;
    expect(cards.length).toBe(1);
    expect(cards[0].textContent).toContain('Honda Civic');
  });

  it('exibe mensagem amigável de erro em falha de API mantendo o veículo na lista e permitindo nova tentativa (CA9)', async () => {
    vehiclesSignal.set([mockVehicles[0]]);
    deleteVehicleMock.mockRejectedValueOnce(new Error('Network failure'));

    fixture = TestBed.createComponent(VehiclesComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const deleteBtn = fixture.nativeElement.querySelector(
      '[data-testid="delete-vehicle-btn"]',
    ) as HTMLButtonElement;
    deleteBtn.click();
    fixture.detectChanges();

    const confirmBtn = fixture.nativeElement.querySelector(
      '[data-testid="confirm-delete-btn"]',
    ) as HTMLButtonElement;
    confirmBtn.click();
    await fixture.whenStable();
    fixture.detectChanges();

    const deleteError = fixture.nativeElement.querySelector(
      '[data-testid="delete-error"]',
    ) as HTMLElement;
    expect(deleteError).toBeTruthy();
    expect(deleteError.textContent?.trim().length).toBeGreaterThan(0);
    expect(confirmBtn.disabled).toBe(false);

    const cards = fixture.nativeElement.querySelectorAll(
      '[data-testid="vehicle-card"]',
    ) as NodeListOf<HTMLElement>;
    expect(cards.length).toBe(1);
    expect(cards[0].textContent).toContain('Fiat Uno');
  });

  it('exibe a mensagem de bloqueio por carona ativa ao tentar confirmar exclusão com carona agendada (CA8)', async () => {
    vehiclesSignal.set([mockVehicles[0]]);
    deleteVehicleMock.mockRejectedValueOnce(new Error(ACTIVE_RIDES_LOCK_MESSAGE));

    fixture = TestBed.createComponent(VehiclesComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const deleteBtn = fixture.nativeElement.querySelector(
      '[data-testid="delete-vehicle-btn"]',
    ) as HTMLButtonElement;
    deleteBtn.click();
    fixture.detectChanges();

    const confirmBtn = fixture.nativeElement.querySelector(
      '[data-testid="confirm-delete-btn"]',
    ) as HTMLButtonElement;
    confirmBtn.click();
    await fixture.whenStable();
    fixture.detectChanges();

    const deleteError = fixture.nativeElement.querySelector(
      '[data-testid="delete-error"]',
    ) as HTMLElement;
    expect(deleteError?.textContent).toContain(ACTIVE_RIDES_LOCK_MESSAGE);
  });

  it('desabilita cadastrar, editar e excluir com aviso visível offline, bloqueia envio por Enter e reabilita ao reconectar (CA2, CA3)', async () => {
    vehiclesSignal.set([mockVehicles[0]]);

    fixture = TestBed.createComponent(VehiclesComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    setInputValue('#brand_model', 'Chevrolet Onix');
    setInputValue('#color', 'Preto');
    setInputValue('#plate', 'ABC1D23');
    setInputValue('#seats', '4');
    fixture.detectChanges();

    const submitBtn = fixture.nativeElement.querySelector(
      '[data-testid="vehicle-submit"]',
    ) as HTMLButtonElement;
    const editBtn = fixture.nativeElement.querySelector(
      '[data-testid="edit-vehicle-btn"]',
    ) as HTMLButtonElement;
    const deleteBtn = fixture.nativeElement.querySelector(
      '[data-testid="delete-vehicle-btn"]',
    ) as HTMLButtonElement;

    expect(submitBtn.disabled).toBe(false);
    expect(editBtn.disabled).toBe(false);
    expect(deleteBtn.disabled).toBe(false);
    expect(fixture.nativeElement.querySelector('[data-testid="offline-notice"]')).toBeNull();

    window.dispatchEvent(new Event('offline'));
    fixture.detectChanges();

    expect(submitBtn.disabled).toBe(true);
    expect(editBtn.disabled).toBe(true);
    expect(deleteBtn.disabled).toBe(true);
    const notices = fixture.nativeElement.querySelectorAll(
      '[data-testid="offline-notice"]',
    ) as NodeListOf<HTMLElement>;
    expect(notices.length).toBeGreaterThanOrEqual(1);
    expect(notices[0].textContent).toContain('Ação indisponível sem conexão com a internet.');

    await fixture.componentInstance.onSubmit();
    fixture.componentInstance.startEdit(mockVehicles[0]);
    fixture.componentInstance.requestDelete(mockVehicles[0]);
    expect(createVehicleMock).not.toHaveBeenCalled();
    expect(fixture.componentInstance.isEditing()).toBe(false);
    expect(fixture.componentInstance.vehiclePendingDeletion()).toBeNull();

    window.dispatchEvent(new Event('online'));
    fixture.detectChanges();

    expect(submitBtn.disabled).toBe(false);
    expect(editBtn.disabled).toBe(false);
    expect(deleteBtn.disabled).toBe(false);
    expect(fixture.nativeElement.querySelector('[data-testid="offline-notice"]')).toBeNull();
  });

  it('encerra loading, preserva os campos preenchidos e exibe erro de conexão em falha de rede ao cadastrar ou excluir veículo (CA5)', async () => {
    vehiclesSignal.set([mockVehicles[0]]);

    fixture = TestBed.createComponent(VehiclesComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    setInputValue('#brand_model', 'Renault Sandero');
    setInputValue('#color', 'Cinza');
    setInputValue('#plate', 'DEF5678');
    setInputValue('#seats', '5');
    fixture.detectChanges();

    createVehicleMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    await fixture.componentInstance.onSubmit();
    fixture.detectChanges();

    expect(fixture.componentInstance.submitting()).toBe(false);
    const formError = fixture.nativeElement.querySelector(
      '[data-testid="form-error"]',
    ) as HTMLElement;
    expect(formError?.textContent).toContain(OFFLINE_ACTION_ERROR_MESSAGE);
    expect((fixture.nativeElement.querySelector('#brand_model') as HTMLInputElement).value).toBe(
      'Renault Sandero',
    );
    expect((fixture.nativeElement.querySelector('#color') as HTMLInputElement).value).toBe('Cinza');
    expect((fixture.nativeElement.querySelector('#plate') as HTMLInputElement).value).toBe(
      'DEF5678',
    );
    expect((fixture.nativeElement.querySelector('#seats') as HTMLInputElement).value).toBe('5');

    const deleteBtn = fixture.nativeElement.querySelector(
      '[data-testid="delete-vehicle-btn"]',
    ) as HTMLButtonElement;
    deleteBtn.click();
    fixture.detectChanges();

    deleteVehicleMock.mockRejectedValueOnce({ status: 0 });
    await fixture.componentInstance.confirmDelete();
    fixture.detectChanges();

    expect(fixture.componentInstance.deleting()).toBe(false);
    const deleteError = fixture.nativeElement.querySelector(
      '[data-testid="delete-error"]',
    ) as HTMLElement;
    expect(deleteError?.textContent).toContain(OFFLINE_ACTION_ERROR_MESSAGE);
  });
});
