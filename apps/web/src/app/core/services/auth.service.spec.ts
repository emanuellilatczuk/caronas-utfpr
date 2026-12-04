import { TestBed } from '@angular/core/testing';
import type { Session, User as SupabaseUser } from '@supabase/supabase-js';
import { LoginCredentials, RegisterData } from '../models/user.model';
import { AuthService } from './auth.service';
import { OfflineCacheService } from './offline-cache.service';
import { SupabaseService } from './supabase.service';

describe('AuthService', () => {
  let service: AuthService;
  let authChangeCallback: ((event: string, session: Session | null) => void) | null;
  let unsubscribeSpy: ReturnType<typeof vi.fn>;
  let mockAuth: {
    signUp: ReturnType<typeof vi.fn>;
    signInWithPassword: ReturnType<typeof vi.fn>;
    signOut: ReturnType<typeof vi.fn>;
    getSession: ReturnType<typeof vi.fn>;
    onAuthStateChange: ReturnType<typeof vi.fn>;
  };

  const mockSupabaseUser: SupabaseUser = {
    id: 'user-123',
    app_metadata: {},
    user_metadata: {
      name: 'Estudante UTFPR',
      gender: 'female',
    },
    aud: 'authenticated',
    created_at: '2026-11-15T12:00:00.000Z',
    email: 'estudante@alunos.utfpr.edu.br',
  } as SupabaseUser;

  const mockSession: Session = {
    access_token: 'jwt-access-token-123',
    refresh_token: 'refresh-token-123',
    expires_in: 3600,
    token_type: 'bearer',
    user: mockSupabaseUser,
  };

  const expectedUser = {
    id: 'user-123',
    name: 'Estudante UTFPR',
    email: 'estudante@alunos.utfpr.edu.br',
    gender: 'female' as const,
    avatar_url: undefined,
    created_at: '2026-11-15T12:00:00.000Z',
  };

  beforeEach(() => {
    TestBed.resetTestingModule();
    authChangeCallback = null;
    unsubscribeSpy = vi.fn();

    mockAuth = {
      signUp: vi.fn(),
      signInWithPassword: vi.fn(),
      signOut: vi.fn().mockResolvedValue({ error: null }),
      getSession: vi.fn().mockResolvedValue({ data: { session: null }, error: null }),
      onAuthStateChange: vi.fn((cb: (event: string, session: Session | null) => void) => {
        authChangeCallback = cb;
        return {
          data: {
            subscription: {
              unsubscribe: unsubscribeSpy,
            },
          },
        };
      }),
    };

    TestBed.configureTestingModule({
      providers: [
        AuthService,
        {
          provide: SupabaseService,
          useValue: {
            client: {
              auth: mockAuth,
            },
          },
        },
      ],
    });

    service = TestBed.inject(AuthService);
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('deve inicializar desautenticado quando não houver sessão ativa', () => {
    expect(service.currentUser()).toBeNull();
    expect(service.accessToken()).toBeNull();
    expect(service.isAuthenticated()).toBe(false);
    expect(mockAuth.onAuthStateChange).toHaveBeenCalledTimes(1);
    expect(mockAuth.getSession).toHaveBeenCalledTimes(1);
  });

  it('deve atualizar currentUser e accessToken quando onAuthStateChange emitir sessão', () => {
    authChangeCallback?.('SIGNED_IN', mockSession);

    expect(service.currentUser()).toEqual(expectedUser);
    expect(service.accessToken()).toBe('jwt-access-token-123');
    expect(service.isAuthenticated()).toBe(true);

    authChangeCallback?.('SIGNED_OUT', null);

    expect(service.currentUser()).toBeNull();
    expect(service.accessToken()).toBeNull();
    expect(service.isAuthenticated()).toBe(false);
  });

  it('deve cancelar a inscrição de onAuthStateChange ao destruir o serviço', () => {
    expect(unsubscribeSpy).not.toHaveBeenCalled();

    TestBed.resetTestingModule();

    expect(unsubscribeSpy).toHaveBeenCalledTimes(1);
  });

  describe('register', () => {
    const registerData: RegisterData = {
      name: 'Estudante UTFPR',
      email: 'estudante@alunos.utfpr.edu.br',
      password: 'senhaSegura123',
      gender: 'female',
    };

    it('deve criar conta com user_metadata (name, gender) e iniciar sessão quando session estiver presente (CA1)', async () => {
      mockAuth.signUp.mockResolvedValue({
        data: { user: mockSupabaseUser, session: mockSession },
        error: null,
      });

      const result = await service.register(registerData);

      expect(mockAuth.signUp).toHaveBeenCalledWith({
        email: registerData.email,
        password: registerData.password,
        options: {
          data: {
            name: registerData.name,
            gender: registerData.gender,
          },
        },
      });
      expect(result).toEqual({
        user: expectedUser,
        sessionActive: true,
      });
      expect(service.currentUser()).toEqual(expectedUser);
      expect(service.accessToken()).toBe('jwt-access-token-123');
      expect(service.isAuthenticated()).toBe(true);
    });

    it('deve retornar sessionActive false quando Supabase criar usuário sem sessão ativa', async () => {
      mockAuth.signUp.mockResolvedValue({
        data: { user: mockSupabaseUser, session: null },
        error: null,
      });

      const result = await service.register(registerData);

      expect(result).toEqual({
        user: expectedUser,
        sessionActive: false,
      });
      expect(service.currentUser()).toBeNull();
      expect(service.accessToken()).toBeNull();
      expect(service.isAuthenticated()).toBe(false);
    });

    it('deve traduzir erro de e-mail duplicado no cadastro (CA6)', async () => {
      mockAuth.signUp.mockResolvedValue({
        data: { user: null, session: null },
        error: { message: 'User already registered', status: 422, code: 'user_already_exists' },
      });

      await expect(service.register(registerData)).rejects.toThrow('Este e-mail já está em uso');
      expect(service.currentUser()).toBeNull();
      expect(service.accessToken()).toBeNull();
    });

    it('deve traduzir falha de rede no cadastro (CA14)', async () => {
      mockAuth.signUp.mockRejectedValue(new TypeError('Failed to fetch'));

      await expect(service.register(registerData)).rejects.toThrow(
        'Não foi possível conectar ao servidor de autenticação. Tente novamente.'
      );
    });
  });

  describe('login', () => {
    const credentials: LoginCredentials = {
      email: 'estudante@alunos.utfpr.edu.br',
      password: 'senhaSegura123',
    };

    it('deve autenticar via signInWithPassword e popular currentUser e accessToken (CA2)', async () => {
      mockAuth.signInWithPassword.mockResolvedValue({
        data: { user: mockSupabaseUser, session: mockSession },
        error: null,
      });

      const loggedUser = await service.login(credentials);

      expect(mockAuth.signInWithPassword).toHaveBeenCalledWith({
        email: credentials.email,
        password: credentials.password,
      });
      expect(loggedUser).toEqual(expectedUser);
      expect(service.currentUser()).toEqual(expectedUser);
      expect(service.accessToken()).toBe('jwt-access-token-123');
      expect(service.isAuthenticated()).toBe(true);
    });

    it('deve traduzir erro de credenciais inválidas sem indicar qual campo falhou (CA5)', async () => {
      mockAuth.signInWithPassword.mockResolvedValue({
        data: { user: null, session: null },
        error: { message: 'Invalid login credentials', status: 400, code: 'invalid_credentials' },
      });

      await expect(service.login(credentials)).rejects.toThrow('E-mail ou senha inválidos');
      expect(service.currentUser()).toBeNull();
      expect(service.accessToken()).toBeNull();
      expect(service.isAuthenticated()).toBe(false);
    });

    it('deve traduzir falha de rede retornada como AuthRetryableFetchError no login (CA14)', async () => {
      mockAuth.signInWithPassword.mockResolvedValue({
        data: { user: null, session: null },
        error: { name: 'AuthRetryableFetchError', message: 'Failed to fetch', status: 0 },
      });

      await expect(service.login(credentials)).rejects.toThrow(
        'Não foi possível conectar ao servidor de autenticação. Tente novamente.'
      );
    });
  });

  describe('logout', () => {
    it('deve chamar signOut() e limpar estado local (CA13)', async () => {
      authChangeCallback?.('SIGNED_IN', mockSession);
      expect(service.isAuthenticated()).toBe(true);

      await service.logout();

      expect(mockAuth.signOut).toHaveBeenCalledTimes(1);
      expect(service.currentUser()).toBeNull();
      expect(service.accessToken()).toBeNull();
      expect(service.isAuthenticated()).toBe(false);
    });
  });

  describe('ensureSessionRestored', () => {
    it('deve aguardar getSession() uma única vez e restaurar sessão ativa em currentUser e accessToken (CA10)', async () => {
      let resolveGetSession!: (value: { data: { session: Session | null }; error: null }) => void;
      const getSessionPromise = new Promise<{ data: { session: Session | null }; error: null }>(
        (resolve) => {
          resolveGetSession = resolve;
        }
      );

      TestBed.resetTestingModule();
      mockAuth.getSession = vi.fn().mockReturnValue(getSessionPromise);

      TestBed.configureTestingModule({
        providers: [
          AuthService,
          {
            provide: SupabaseService,
            useValue: {
              client: {
                auth: mockAuth,
              },
            },
          },
        ],
      });

      const freshService = TestBed.inject(AuthService);
      expect(freshService.isAuthenticated()).toBe(false);

      const firstRestore = freshService.ensureSessionRestored();
      const secondRestore = freshService.ensureSessionRestored();

      resolveGetSession({ data: { session: mockSession }, error: null });
      await Promise.all([firstRestore, secondRestore]);

      expect(mockAuth.getSession).toHaveBeenCalledTimes(1);
      expect(freshService.currentUser()).toEqual(expectedUser);
      expect(freshService.accessToken()).toBe('jwt-access-token-123');
      expect(freshService.isAuthenticated()).toBe(true);
    });

    it('deve tratar falha de rede em getSession() sem travar e manter estado desautenticado (CA14)', async () => {
      TestBed.resetTestingModule();
      mockAuth.getSession = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));

      TestBed.configureTestingModule({
        providers: [
          AuthService,
          {
            provide: SupabaseService,
            useValue: {
              client: {
                auth: mockAuth,
              },
            },
          },
        ],
      });

      const freshService = TestBed.inject(AuthService);

      await expect(freshService.ensureSessionRestored()).resolves.toBeUndefined();
      expect(freshService.currentUser()).toBeNull();
      expect(freshService.accessToken()).toBeNull();
      expect(freshService.isAuthenticated()).toBe(false);
    });
  });

  describe('logout e limpeza de cache offline (CA6)', () => {
    it('deve limpar todo o cache offline do localStorage no logout() mesmo se signOut() falhar', async () => {
      localStorage.clear();
      const cacheService = TestBed.inject(OfflineCacheService);
      cacheService.savePassengerRequests('user-123', [
        {
          id: 'req-1',
          ride_id: 'ride-1',
          passenger_id: 'user-123',
          status: 'accepted',
          expires_at: '2026-12-10T17:00:00.000Z',
          created_at: '2026-12-05T10:00:00.000Z',
          pin_code: '9999',
        },
      ]);

      mockAuth.signOut.mockRejectedValueOnce(new Error('Network error'));

      await expect(service.logout()).rejects.toThrow('Network error');
      expect(cacheService.getPassengerRequests('user-123')).toBeNull();
      expect(service.currentUser()).toBeNull();
      expect(service.accessToken()).toBeNull();
      localStorage.clear();
    });
  });
});
