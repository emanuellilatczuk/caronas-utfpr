import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { App } from './app';

describe('App', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should create the app', async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([])],
    }).compileComponents();

    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render router outlet', async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([])],
    }).compileComponents();

    const fixture = TestBed.createComponent(App);
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('router-outlet')).toBeTruthy();
  });

  it('exibe o banner "Você está offline" imediatamente ao inicializar sem rede (CA6)', async () => {
    vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(false);

    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([])],
    }).compileComponents();

    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;
    const banner = compiled.querySelector('[role="status"]');
    expect(banner?.textContent).toContain('Você está offline');
    expect(compiled.querySelector('router-outlet')).toBeTruthy();
  });

  it('exibe e remove o banner no shell raiz conforme eventos offline e online (CA1, CA3)', async () => {
    vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(true);

    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([])],
    }).compileComponents();

    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('[role="status"]')).toBeNull();

    window.dispatchEvent(new Event('offline'));
    await fixture.whenStable();
    expect(compiled.querySelector('[role="status"]')?.textContent).toContain('Você está offline');

    window.dispatchEvent(new Event('online'));
    await fixture.whenStable();
    expect(compiled.querySelector('[role="status"]')).toBeNull();
  });
});
