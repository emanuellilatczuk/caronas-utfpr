import { HttpErrorResponse } from '@angular/common/http';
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

  describe('isNetworkFailure', () => {
    it('retorna true quando o serviço está offline mesmo para erro genérico', () => {
      vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(false);

      TestBed.configureTestingModule({});
      const service = TestBed.inject(NetworkStatusService);

      expect(service.isNetworkFailure(new Error('Falha qualquer'))).toBe(true);
    });

    it('retorna true para Error encapsulando HttpErrorResponse com status 0 em cause', () => {
      vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(true);

      TestBed.configureTestingModule({});
      const service = TestBed.inject(NetworkStatusService);
      const httpError = new HttpErrorResponse({ status: 0, statusText: 'Unknown Error' });
      const wrappedError = new Error('Erro de rede', { cause: httpError });

      expect(service.isNetworkFailure(wrappedError)).toBe(true);
    });

    it('retorna true para TypeError de fetch ou network', () => {
      vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(true);

      TestBed.configureTestingModule({});
      const service = TestBed.inject(NetworkStatusService);

      expect(service.isNetworkFailure(new TypeError('Failed to fetch'))).toBe(true);
    });

    it('retorna true para erro com status 0 direto', () => {
      vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(true);

      TestBed.configureTestingModule({});
      const service = TestBed.inject(NetworkStatusService);
      const httpError = new HttpErrorResponse({ status: 0, statusText: 'Unknown Error' });

      expect(service.isNetworkFailure(httpError)).toBe(true);
    });

    it('retorna false quando online e o erro não representa falha de rede', () => {
      vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(true);

      TestBed.configureTestingModule({});
      const service = TestBed.inject(NetworkStatusService);
      const serverError = new Error('Erro interno', {
        cause: new HttpErrorResponse({ status: 500, statusText: 'Server Error' }),
      });

      expect(service.isNetworkFailure(new Error('Erro de validação'))).toBe(false);
      expect(service.isNetworkFailure(serverError)).toBe(false);
    });
  });
});
