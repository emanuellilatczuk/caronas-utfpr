import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { OfflineBannerComponent } from './offline-banner.component';
import { NetworkStatusService } from '../../../core/services/network-status.service';

describe('OfflineBannerComponent', () => {
  let fixture: ComponentFixture<OfflineBannerComponent>;
  let isOfflineSignal: ReturnType<typeof signal<boolean>>;

  beforeEach(async () => {
    isOfflineSignal = signal(false);

    await TestBed.configureTestingModule({
      imports: [OfflineBannerComponent],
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

    fixture = TestBed.createComponent(OfflineBannerComponent);
    await fixture.whenStable();
  });

  it('não exibe o banner quando está online', () => {
    const banner = (fixture.nativeElement as HTMLElement).querySelector('[role="status"]');
    expect(banner).toBeNull();
  });

  it('exibe o banner fixo "Você está offline" com acessibilidade quando isOffline() é true (CA1)', async () => {
    isOfflineSignal.set(true);
    await fixture.whenStable();

    const banner = (fixture.nativeElement as HTMLElement).querySelector(
      '[role="status"]',
    ) as HTMLElement | null;

    expect(banner).not.toBeNull();
    expect(banner?.getAttribute('aria-live')).toBe('polite');
    expect(banner?.textContent).toContain('Você está offline');
  });

  it('remove o banner automaticamente quando a conexão é restabelecida (CA3)', async () => {
    isOfflineSignal.set(true);
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).querySelector('[role="status"]')).not.toBeNull();

    isOfflineSignal.set(false);
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).querySelector('[role="status"]')).toBeNull();
  });
});
