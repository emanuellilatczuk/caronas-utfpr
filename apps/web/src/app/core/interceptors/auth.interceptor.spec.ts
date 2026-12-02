import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal, WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { AuthService } from '../services/auth.service';
import { authInterceptor } from './auth.interceptor';

describe('authInterceptor', () => {
  let http: HttpClient;
  let httpTesting: HttpTestingController;
  let accessTokenSignal: WritableSignal<string | null>;

  const supabaseRidesUrl = `${environment.supabaseUrl}/rest/v1/rides`;

  beforeEach(() => {
    accessTokenSignal = signal<string | null>(null);

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        {
          provide: AuthService,
          useValue: {
            accessToken: accessTokenSignal.asReadonly(),
          },
        },
      ],
    });

    http = TestBed.inject(HttpClient);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('deve anexar apikey e Authorization: Bearer <token> em requisições para environment.supabaseUrl quando há sessão ativa (CA11)', () => {
    accessTokenSignal.set('jwt-token-supabase-123');

    http.get(supabaseRidesUrl).subscribe();

    const req = httpTesting.expectOne(supabaseRidesUrl);
    expect(req.request.headers.get('apikey')).toBe(environment.supabaseKey);
    expect(req.request.headers.get('Authorization')).toBe('Bearer jwt-token-supabase-123');
    req.flush([]);
  });

  it('não deve anexar apikey nem Authorization em requisições para URLs externas mesmo com sessão ativa (CA11)', () => {
    accessTokenSignal.set('jwt-token-supabase-123');

    http.get('https://viacep.com.br/ws/80010010/json/').subscribe();

    const req = httpTesting.expectOne('https://viacep.com.br/ws/80010010/json/');
    expect(req.request.headers.has('apikey')).toBe(false);
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({});
  });

  it('deve anexar apikey mas não Authorization em requisições para environment.supabaseUrl quando não há token ativo (CA11)', () => {
    accessTokenSignal.set(null);

    http.get(supabaseRidesUrl).subscribe();

    const req = httpTesting.expectOne(supabaseRidesUrl);
    expect(req.request.headers.get('apikey')).toBe(environment.supabaseKey);
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush([]);
  });

  it('deve preservar outros cabeçalhos da requisição ao anexar apikey e Authorization', () => {
    accessTokenSignal.set('jwt-token-supabase-123');

    http
      .post(
        supabaseRidesUrl,
        { origin: 'UTFPR' },
        {
          headers: {
            'X-Custom-Header': 'passai',
            Prefer: 'return=representation',
          },
        },
      )
      .subscribe();

    const req = httpTesting.expectOne(supabaseRidesUrl);
    expect(req.request.headers.get('apikey')).toBe(environment.supabaseKey);
    expect(req.request.headers.get('Authorization')).toBe('Bearer jwt-token-supabase-123');
    expect(req.request.headers.get('X-Custom-Header')).toBe('passai');
    expect(req.request.headers.get('Prefer')).toBe('return=representation');
    req.flush([{}]);
  });
});
