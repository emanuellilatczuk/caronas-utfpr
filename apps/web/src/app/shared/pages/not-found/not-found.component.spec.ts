import { Location } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../../../app.routes';
import { AuthService } from '../../../core/services/auth.service';
import { NotFoundComponent } from './not-found.component';

describe('NotFoundComponent', () => {
  describe('renderização unitária', () => {
    beforeEach(async () => {
      await TestBed.configureTestingModule({
        imports: [NotFoundComponent],
        providers: [provideRouter([])],
      }).compileComponents();
    });

    it('deve exibir a mensagem de página não encontrada e um link para /home (CA4)', () => {
      const fixture = TestBed.createComponent(NotFoundComponent);
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.textContent).toContain('Página não encontrada');

      const homeLink = compiled.querySelector('a[href="/home"]');
      expect(homeLink).toBeTruthy();
      expect(homeLink?.textContent).toContain('Voltar para o início');
    });
  });

  describe('roteamento público e redirecionamento do guard', () => {
    let authServiceMock: {
      ensureSessionRestored: () => Promise<void>;
      isAuthenticated: () => boolean;
    };

    beforeEach(async () => {
      authServiceMock = {
        ensureSessionRestored: () => Promise.resolve(),
        isAuthenticated: () => false,
      };

      await TestBed.configureTestingModule({
        providers: [
          provideRouter(routes),
          {
            provide: AuthService,
            useValue: authServiceMock,
          },
        ],
      }).compileComponents();
    });

    it('deve renderizar NotFoundComponent publicamente ao acessar rota inválida /qualquer-coisa (CA4)', async () => {
      const harness = await RouterTestingHarness.create();
      const component = await harness.navigateByUrl('/qualquer-coisa', NotFoundComponent);

      expect(component).toBeInstanceOf(NotFoundComponent);
      const location = TestBed.inject(Location);
      expect(location.path()).toBe('/qualquer-coisa');
    });

    it('deve renderizar NotFoundComponent publicamente ao acessar /not-found (CA4)', async () => {
      const harness = await RouterTestingHarness.create();
      const component = await harness.navigateByUrl('/not-found', NotFoundComponent);

      expect(component).toBeInstanceOf(NotFoundComponent);
      const location = TestBed.inject(Location);
      expect(location.path()).toBe('/not-found');
    });

    it('deve redirecionar visitante não autenticado para /login ao navegar para /home a partir da página não encontrada (CA5)', async () => {
      const harness = await RouterTestingHarness.create();
      await harness.navigateByUrl('/qualquer-coisa', NotFoundComponent);

      const link = harness.routeNativeElement?.querySelector('a[href="/home"]') as HTMLAnchorElement | null;
      expect(link).toBeTruthy();

      const router = TestBed.inject(Router);
      link?.click();
      await harness.fixture.whenStable();

      expect(router.url).toContain('/login');
    });
  });
});
