import {
  HttpClient,
  HttpErrorResponse,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { vi } from 'vitest';
import { environment } from '../../../environments/environment';
import { appConfig } from '../../app.config';
import { AuthService } from '../services/auth.service';
import { errorInterceptor } from './error.interceptor';

describe('errorInterceptor', () => {
  let http: HttpClient;
  let httpTesting: HttpTestingController;
  let authServiceMock: { logout: ReturnType<typeof vi.fn> };
  let routerMock: { navigate: ReturnType<typeof vi.fn> };

  const supabaseRidesUrl = `${environment.supabaseUrl}/rest/v1/rides`;

  beforeEach(() => {
    authServiceMock = {
      logout: vi.fn().mockResolvedValue(undefined),
    };
    routerMock = {
      navigate: vi.fn().mockResolvedValue(true),
    };

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: authServiceMock },
        { provide: Router, useValue: routerMock },
      ],
    });

    http = TestBed.inject(HttpClient);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('deve chamar authService.logout() e navegar para /login quando Supabase retorna HTTP 401 (CA12)', async () => {
    let capturedError: HttpErrorResponse | undefined;

    http.get(supabaseRidesUrl).subscribe({
      error: (err: HttpErrorResponse) => {
        capturedError = err;
      },
    });

    const req = httpTesting.expectOne(supabaseRidesUrl);
    req.flush({ message: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' });

    await vi.waitFor(() => {
      expect(authServiceMock.logout).toHaveBeenCalledTimes(1);
      expect(routerMock.navigate).toHaveBeenCalledWith(['/login']);
    });

    expect(capturedError?.status).toBe(401);
  });

  it('não deve chamar logout nem navegar para /login quando API retorna 404', () => {
    let error404: HttpErrorResponse | undefined;

    http.get(`${supabaseRidesUrl}?id=eq.inexistente`).subscribe({
      error: (err: HttpErrorResponse) => {
        error404 = err;
      },
    });
    const req404 = httpTesting.expectOne(`${supabaseRidesUrl}?id=eq.inexistente`);
    req404.flush({ message: 'Not Found' }, { status: 404, statusText: 'Not Found' });

    expect(error404?.status).toBe(404);
    expect(authServiceMock.logout).not.toHaveBeenCalled();
    expect(routerMock.navigate).not.toHaveBeenCalled();
  });

  it('deve converter erro de rede (status 0) em mensagem amigável sem chamar logout', () => {
    let capturedError: Error | undefined;

    http.get(supabaseRidesUrl).subscribe({
      error: (err: Error) => {
        capturedError = err;
      },
    });

    const req = httpTesting.expectOne(supabaseRidesUrl);
    req.error(new ProgressEvent('error'), { status: 0, statusText: 'Unknown Error' });

    expect(capturedError).toBeInstanceOf(Error);
    expect(capturedError?.message).toBe(
      'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.',
    );
    expect(authServiceMock.logout).not.toHaveBeenCalled();
    expect(routerMock.navigate).not.toHaveBeenCalled();
  });

  it('deve converter erro 5xx em mensagem amigável sem chamar logout', () => {
    let capturedError: Error | undefined;

    http.get(supabaseRidesUrl).subscribe({
      error: (err: Error) => {
        capturedError = err;
      },
    });

    const req = httpTesting.expectOne(supabaseRidesUrl);
    req.flush({ message: 'Server Error' }, { status: 500, statusText: 'Internal Server Error' });

    expect(capturedError).toBeInstanceOf(Error);
    expect(capturedError?.message).toBe(
      'O servidor está temporariamente indisponível. Tente novamente em instantes.',
    );
    expect(authServiceMock.logout).not.toHaveBeenCalled();
    expect(routerMock.navigate).not.toHaveBeenCalled();
  });

  it('não deve chamar logout nem navegar para /login quando URL externa retorna 401', () => {
    let externalError: HttpErrorResponse | undefined;

    http.get('https://viacep.com.br/ws/80010010/json/').subscribe({
      error: (err: HttpErrorResponse) => {
        externalError = err;
      },
    });

    const req = httpTesting.expectOne('https://viacep.com.br/ws/80010010/json/');
    req.flush({}, { status: 401, statusText: 'Unauthorized' });

    expect(externalError?.status).toBe(401);
    expect(authServiceMock.logout).not.toHaveBeenCalled();
    expect(routerMock.navigate).not.toHaveBeenCalled();
  });
});

describe('appConfig HTTP interceptors', () => {
  it('deve prover HttpClient com authInterceptor e errorInterceptor registrados (CA11, CA12)', async () => {
    const authServiceMock = {
      accessToken: signal<string | null>('jwt-app-config-token').asReadonly(),
      logout: vi.fn().mockResolvedValue(undefined),
    };
    const routerMock = {
      navigate: vi.fn().mockResolvedValue(true),
    };

    TestBed.configureTestingModule({
      providers: [
        ...appConfig.providers,
        provideHttpClientTesting(),
        { provide: AuthService, useValue: authServiceMock },
        { provide: Router, useValue: routerMock },
      ],
    });

    const http = TestBed.inject(HttpClient);
    const httpTesting = TestBed.inject(HttpTestingController);
    const supabaseRidesUrl = `${environment.supabaseUrl}/rest/v1/rides`;

    http.get(supabaseRidesUrl).subscribe({
      error: () => undefined,
    });

    const req = httpTesting.expectOne(supabaseRidesUrl);
    expect(req.request.headers.get('apikey')).toBe(environment.supabaseKey);
    expect(req.request.headers.get('Authorization')).toBe('Bearer jwt-app-config-token');
    req.flush({}, { status: 401, statusText: 'Unauthorized' });

    await vi.waitFor(() => {
      expect(authServiceMock.logout).toHaveBeenCalledTimes(1);
      expect(routerMock.navigate).toHaveBeenCalledWith(['/login']);
    });

    httpTesting.verify();
  });
});
