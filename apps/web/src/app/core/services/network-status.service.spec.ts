import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { NetworkStatusService } from './network-status.service';

describe('NetworkStatusService', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('inicializa como online quando navigator.onLine é true', () => {
    vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(true);

    TestBed.configureTestingModule({});
    const service = TestBed.inject(NetworkStatusService);

    expect(service.isOnline()).toBe(true);
    expect(service.isOffline()).toBe(false);
  });

  it('inicializa como offline quando navigator.onLine é false (CA6)', () => {
    vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(false);

    TestBed.configureTestingModule({});
    const service = TestBed.inject(NetworkStatusService);

    expect(service.isOnline()).toBe(false);
    expect(service.isOffline()).toBe(true);
  });

  it('muda para offline ao disparar o evento offline em window (CA1)', () => {
    vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(true);

    TestBed.configureTestingModule({});
    const service = TestBed.inject(NetworkStatusService);

    window.dispatchEvent(new Event('offline'));

    expect(service.isOnline()).toBe(false);
    expect(service.isOffline()).toBe(true);
  });

  it('retorna automaticamente para online ao disparar o evento online em window (CA3)', () => {
    vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(true);

    TestBed.configureTestingModule({});
    const service = TestBed.inject(NetworkStatusService);

    window.dispatchEvent(new Event('offline'));
    expect(service.isOffline()).toBe(true);

    window.dispatchEvent(new Event('online'));
    expect(service.isOnline()).toBe(true);
    expect(service.isOffline()).toBe(false);
  });

  it('remove os listeners de window ao destruir o serviço', () => {
    vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(true);

    TestBed.configureTestingModule({});
    const service = TestBed.inject(NetworkStatusService);

    TestBed.resetTestingModule();
    window.dispatchEvent(new Event('offline'));

    expect(service.isOnline()).toBe(true);
    expect(service.isOffline()).toBe(false);
  });
});
