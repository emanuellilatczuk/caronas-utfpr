import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from './app.routes';
import { AuthService } from './core/services/auth.service';
import { User } from './core/models/user.model';
import { NotFoundComponent } from './shared/pages/not-found/not-found.component';

describe('App Routes Integration', () => {
  let router: Router;
  let isAuthenticatedSignal: ReturnType<typeof signal<boolean>>;
  let currentUserSignal: ReturnType<typeof signal<User | null>>;

  const mockUser: User = {
    id: 'user-routes-1',
    name: 'Teste Rotas',
    email: 'teste@alunos.utfpr.edu.br',
    gender: 'female',
    created_at: new Date().toISOString(),
  };

  const setupTestingModule = (
    isAuth: boolean,
    ensureSessionRestoredImpl: () => Promise<void> = () => Promise.resolve()
  ) => {
    isAuthenticatedSignal = signal<boolean>(isAuth);
    currentUserSignal = signal<User | null>(isAuth ? mockUser : null);

    const authServiceMock = {
      isAuthenticated: () => isAuthenticatedSignal(),
      currentUser: () => currentUserSignal(),
      ensureSessionRestored: vi.fn(ensureSessionRestoredImpl),
      logout: () => {
        isAuthenticatedSignal.set(false);
        currentUserSignal.set(null);
      },
    };

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        { provide: AuthService, useValue: authServiceMock },
      ],
    });

    router = TestBed.inject(Router);
  };

  describe('Navegação como Visitante (Não Autenticado)', () => {
    beforeEach(() => {
      setupTestingModule(false);
    });

    it('deve redirecionar /home para /login?returnUrl=/home via authGuard (CA8)', async () => {
      await router.navigateByUrl('/home');
      expect(router.url).toBe('/login?returnUrl=%2Fhome');
    });

    it('deve redirecionar /profile para /login?returnUrl=/profile via authGuard (CA8)', async () => {
      await router.navigateByUrl('/profile');
      expect(router.url).toBe('/login?returnUrl=%2Fprofile');
    });

    it('deve redirecionar /profile/saved-routes para /login?returnUrl=/profile/saved-routes via authGuard (CA8)', async () => {
      await router.navigateByUrl('/profile/saved-routes');
      expect(router.url).toBe('/login?returnUrl=%2Fprofile%2Fsaved-routes');
    });

    it('deve permitir acesso à rota pública /login para visitantes', async () => {
      await router.navigateByUrl('/login');
      expect(router.url).toBe('/login');
    });

    it('deve permitir acesso à rota pública /register para visitantes', async () => {
      await router.navigateByUrl('/register');
      expect(router.url).toBe('/register');
    });

    it('deve redirecionar rota raiz para /home e em seguida para /login com returnUrl', async () => {
      await router.navigateByUrl('');
      expect(router.url).toBe('/login?returnUrl=%2Fhome');
    });
  });

  describe('Navegação como Usuário Autenticado', () => {
    beforeEach(() => {
      setupTestingModule(true);
    });

    it('deve permitir acesso à rota protegida /home (CA1, CA2)', async () => {
      await router.navigateByUrl('/home');
      expect(router.url).toBe('/home');
    });

    it('deve redirecionar /login para /home via guestGuard (CA8)', async () => {
      await router.navigateByUrl('/login');
      expect(router.url).toBe('/home');
    });

    it('deve redirecionar /register para /home via guestGuard (CA8)', async () => {
      await router.navigateByUrl('/register');
      expect(router.url).toBe('/home');
    });

    it('deve exibir NotFoundComponent para rota desconhecida (wildcard) sem redirecionar para /home', async () => {
      const harness = await RouterTestingHarness.create();
      const component = await harness.navigateByUrl('/rota-inexistente', NotFoundComponent);
      expect(component).toBeInstanceOf(NotFoundComponent);
      expect(router.url).toBe('/rota-inexistente');
    });
  });

  describe('Restauração Assíncrona de Sessão (F5)', () => {
    it('deve aguardar ensureSessionRestored() antes de liberar /home no F5 (CA10)', async () => {
      let resolveRestore!: () => void;
      const restorePromise = new Promise<void>((resolve) => {
        resolveRestore = resolve;
      });
      setupTestingModule(false, () => restorePromise);

      const navigationPromise = router.navigateByUrl('/home');
      await Promise.resolve();

      isAuthenticatedSignal.set(true);
      currentUserSignal.set(mockUser);
      resolveRestore();

      const navigated = await navigationPromise;
      expect(navigated).toBe(true);
      expect(router.url).toBe('/home');
    });

    it('deve aguardar ensureSessionRestored() antes de liberar /profile e /profile/saved-routes no F5 (CA10)', async () => {
      let resolveRestore!: () => void;
      const restorePromise = new Promise<void>((resolve) => {
        resolveRestore = resolve;
      });
      setupTestingModule(false, () => restorePromise);

      const navigationPromise = router.navigateByUrl('/profile/saved-routes');
      await Promise.resolve();

      isAuthenticatedSignal.set(true);
      currentUserSignal.set(mockUser);
      resolveRestore();

      const navigated = await navigationPromise;
      expect(navigated).toBe(true);
      expect(router.url).toBe('/profile/saved-routes');
    });

    it('deve aguardar ensureSessionRestored() antes de redirecionar usuário autenticado de /login e /register para /home (CA9, CA10)', async () => {
      let resolveRestore!: () => void;
      const restorePromise = new Promise<void>((resolve) => {
        resolveRestore = resolve;
      });
      setupTestingModule(false, () => restorePromise);

      const loginNavPromise = router.navigateByUrl('/login');
      await Promise.resolve();

      isAuthenticatedSignal.set(true);
      currentUserSignal.set(mockUser);
      resolveRestore();

      await loginNavPromise;
      expect(router.url).toBe('/home');

      await router.navigateByUrl('/register');
      expect(router.url).toBe('/home');
    });

    it('deve redirecionar para /login quando restauração de sessão falhar sem sessão válida no F5 (CA14)', async () => {
      let resolveRestore!: () => void;
      const restorePromise = new Promise<void>((resolve) => {
        resolveRestore = resolve;
      });
      setupTestingModule(false, () => restorePromise);

      const navigationPromise = router.navigateByUrl('/profile');
      await Promise.resolve();
      resolveRestore();

      await navigationPromise;
      expect(router.url).toBe('/login?returnUrl=%2Fprofile');
    });
  });
});
