import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, provideRouter, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { authGuard, guestGuard } from './auth.guard';

describe('Auth Guards', () => {
  let router: Router;
  let isAuthenticatedState: boolean;
  let ensureSessionRestoredSpy: ReturnType<typeof vi.fn<() => Promise<void>>>;
  let authService: {
    isAuthenticated: () => boolean;
    ensureSessionRestored: () => Promise<void>;
  };

  const dummyRoute = {} as ActivatedRouteSnapshot;
  const createMockState = (url: string): RouterStateSnapshot => ({ url } as RouterStateSnapshot);

  const setupTestingModule = (
    isAuthenticated: boolean,
    ensureSessionRestoredImpl: () => Promise<void> = () => Promise.resolve()
  ) => {
    isAuthenticatedState = isAuthenticated;
    ensureSessionRestoredSpy = vi.fn(ensureSessionRestoredImpl);
    authService = {
      isAuthenticated: () => isAuthenticatedState,
      ensureSessionRestored: ensureSessionRestoredSpy,
    };

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authService },
      ],
    });

    router = TestBed.inject(Router);
  };

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  describe('authGuard', () => {
    it('deve permitir acesso (retornar true) quando usuário estiver autenticado', async () => {
      setupTestingModule(true);

      const result = await TestBed.runInInjectionContext(() =>
        authGuard(dummyRoute, createMockState('/home'))
      );

      expect(ensureSessionRestoredSpy).toHaveBeenCalledTimes(1);
      expect(result).toBe(true);
    });

    it('deve aguardar ensureSessionRestored() antes de liberar acesso quando sessão é restaurada (CA10)', async () => {
      let resolveRestore!: () => void;
      const restorePromise = new Promise<void>((resolve) => {
        resolveRestore = resolve;
      });
      setupTestingModule(false, () => restorePromise);

      const resultPromise = TestBed.runInInjectionContext(() =>
        authGuard(dummyRoute, createMockState('/home'))
      );

      expect(ensureSessionRestoredSpy).toHaveBeenCalledTimes(1);

      isAuthenticatedState = true;
      resolveRestore();

      const result = await resultPromise;
      expect(result).toBe(true);
    });

    it('deve bloquear acesso e redirecionar para /login com returnUrl quando visitante não autenticado (CA8)', async () => {
      setupTestingModule(false);

      const result = await TestBed.runInInjectionContext(() =>
        authGuard(dummyRoute, createMockState('/home'))
      );

      expect(ensureSessionRestoredSpy).toHaveBeenCalledTimes(1);
      expect(result instanceof UrlTree).toBe(true);
      const urlTree = result as UrlTree;
      const serialized = router.serializeUrl(urlTree);
      expect(serialized).toBe('/login?returnUrl=%2Fhome');
    });

    it('deve aguardar ensureSessionRestored() e redirecionar para /login quando não houver sessão (CA8, CA14)', async () => {
      let resolveRestore!: () => void;
      const restorePromise = new Promise<void>((resolve) => {
        resolveRestore = resolve;
      });
      setupTestingModule(false, () => restorePromise);

      const resultPromise = TestBed.runInInjectionContext(() =>
        authGuard(dummyRoute, createMockState('/profile/saved-routes'))
      );

      expect(ensureSessionRestoredSpy).toHaveBeenCalledTimes(1);
      resolveRestore();

      const result = await resultPromise;
      expect(result instanceof UrlTree).toBe(true);
      expect(router.serializeUrl(result as UrlTree)).toBe(
        '/login?returnUrl=%2Fprofile%2Fsaved-routes'
      );
    });

    it('deve preservar parâmetros de rota protegida original em returnUrl (CA8)', async () => {
      setupTestingModule(false);

      const result = await TestBed.runInInjectionContext(() =>
        authGuard(dummyRoute, createMockState('/rides/123'))
      );

      expect(result instanceof UrlTree).toBe(true);
      const urlTree = result as UrlTree;
      const serialized = router.serializeUrl(urlTree);
      expect(serialized).toBe('/login?returnUrl=%2Frides%2F123');
    });
  });

  describe('guestGuard', () => {
    it('deve permitir acesso (retornar true) para visitantes não autenticados', async () => {
      setupTestingModule(false);

      const result = await TestBed.runInInjectionContext(() =>
        guestGuard(dummyRoute, createMockState('/login'))
      );

      expect(ensureSessionRestoredSpy).toHaveBeenCalledTimes(1);
      expect(result).toBe(true);
    });

    it('deve aguardar ensureSessionRestored() e liberar /register para visitante não autenticado (CA10)', async () => {
      let resolveRestore!: () => void;
      const restorePromise = new Promise<void>((resolve) => {
        resolveRestore = resolve;
      });
      setupTestingModule(false, () => restorePromise);

      const resultPromise = TestBed.runInInjectionContext(() =>
        guestGuard(dummyRoute, createMockState('/register'))
      );

      expect(ensureSessionRestoredSpy).toHaveBeenCalledTimes(1);
      resolveRestore();

      const result = await resultPromise;
      expect(result).toBe(true);
    });

    it('deve bloquear acesso e redirecionar para /home quando usuário já estiver autenticado (CA9)', async () => {
      setupTestingModule(true);

      const result = await TestBed.runInInjectionContext(() =>
        guestGuard(dummyRoute, createMockState('/login'))
      );

      expect(ensureSessionRestoredSpy).toHaveBeenCalledTimes(1);
      expect(result instanceof UrlTree).toBe(true);
      const urlTree = result as UrlTree;
      const serialized = router.serializeUrl(urlTree);
      expect(serialized).toBe('/home');
    });

    it('deve aguardar ensureSessionRestored() antes de redirecionar usuário autenticado para /home (CA9, CA10)', async () => {
      let resolveRestore!: () => void;
      const restorePromise = new Promise<void>((resolve) => {
        resolveRestore = resolve;
      });
      setupTestingModule(false, () => restorePromise);

      const resultPromise = TestBed.runInInjectionContext(() =>
        guestGuard(dummyRoute, createMockState('/login'))
      );

      expect(ensureSessionRestoredSpy).toHaveBeenCalledTimes(1);
      isAuthenticatedState = true;
      resolveRestore();

      const result = await resultPromise;
      expect(result instanceof UrlTree).toBe(true);
      expect(router.serializeUrl(result as UrlTree)).toBe('/home');
    });
  });
});
