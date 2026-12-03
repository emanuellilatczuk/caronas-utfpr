import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { OfflineNoticeComponent } from './offline-notice.component';
import { NetworkStatusService } from '../../../core/services/network-status.service';

describe('OfflineNoticeComponent', () => {
  let fixture: ComponentFixture<OfflineNoticeComponent>;
  let isOfflineSignal: ReturnType<typeof signal<boolean>>;

  beforeEach(async () => {
    isOfflineSignal = signal(false);

    await TestBed.configureTestingModule({
      imports: [OfflineNoticeComponent],
      providers: [
        {
          provide: NetworkStatusService,
          useValue: {
            isOffline: isOfflineSignal.asReadonly(),
            isOnline: () => !isOfflineSignal(),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(OfflineNoticeComponent);
    await fixture.whenStable();
  });

  it('não exibe a explicação quando o dispositivo está online', () => {
    const notice = (fixture.nativeElement as HTMLElement).querySelector(
      '[data-testid="offline-notice"]',
    );
    expect(notice).toBeNull();
  });

  it('exibe a explicação visível na interface quando isOffline() é true (CA2)', async () => {
    isOfflineSignal.set(true);
    await fixture.whenStable();

    const notice = (fixture.nativeElement as HTMLElement).querySelector(
      '[data-testid="offline-notice"]',
    ) as HTMLElement | null;

    expect(notice).not.toBeNull();
    expect(notice?.getAttribute('role')).toBe('status');
    expect(notice?.textContent).toContain('Ação indisponível sem conexão com a internet.');
  });

  it('remove a explicação automaticamente quando a conexão retorna (CA3)', async () => {
    isOfflineSignal.set(true);
    await fixture.whenStable();
    expect(
      (fixture.nativeElement as HTMLElement).querySelector('[data-testid="offline-notice"]'),
    ).not.toBeNull();

    isOfflineSignal.set(false);
    await fixture.whenStable();
    expect(
      (fixture.nativeElement as HTMLElement).querySelector('[data-testid="offline-notice"]'),
    ).toBeNull();
  });
});
