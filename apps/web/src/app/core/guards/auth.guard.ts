import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

/**
 * Guarda funcional que protege rotas privadas:
 * Aguarda a restauração da sessão do Supabase e, se o usuário não estiver
 * autenticado, bloqueia o acesso e redireciona para /login?returnUrl=<rota-solicitada> (CA8, CA10).
 */
export const authGuard: CanActivateFn = async (_route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  await authService.ensureSessionRestored();

  if (authService.isAuthenticated()) {
    return true;
  }

  return router.createUrlTree(['/login'], {
    queryParams: { returnUrl: state.url },
  });
};

/**
 * Guarda funcional que protege rotas de visitantes (/login, /register):
 * Aguarda a restauração da sessão do Supabase e, se o usuário já estiver
 * autenticado, intercepta a navegação e o redireciona para /home (CA9, CA10).
 */
export const guestGuard: CanActivateFn = async () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  await authService.ensureSessionRestored();

  if (!authService.isAuthenticated()) {
    return true;
  }

  return router.createUrlTree(['/home']);
};
