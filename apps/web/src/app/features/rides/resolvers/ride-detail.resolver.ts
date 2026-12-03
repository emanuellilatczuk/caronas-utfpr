import { inject } from '@angular/core';
import { RedirectCommand, ResolveFn, Router } from '@angular/router';
import { Ride } from '../../../core/models/ride.model';
import { AuthService } from '../../../core/services/auth.service';
import { RideService, SessionExpiredError } from '../../../core/services/ride.service';

export type RideDetailResolution =
  | { status: 'loaded'; ride: Ride }
  | { status: 'error'; rideId: string };

/**
 * Resolve os detalhes da carona antes da ativação da rota `/rides/:id`.
 * Aplica proteção RN08 (Modo Elas por Elas) redirecionando para `/not-found`
 * quando a carona não existe ou é restrita ao perfil do usuário, redireciona
 * para `/login` em sessão expirada e retorna estado recuperável em falhas de rede/500.
 */
export const rideDetailResolver: ResolveFn<RideDetailResolution> = async (route) => {
  const rideService = inject(RideService);
  const authService = inject(AuthService);
  const router = inject(Router);

  const id = route.paramMap.get('id');
  if (!id) {
    return new RedirectCommand(router.parseUrl('/not-found'));
  }

  try {
    const ride = await rideService.getRideById(id);
    if (!ride) {
      return new RedirectCommand(router.parseUrl('/not-found'));
    }

    if (ride.women_only && authService.currentUser()?.gender !== 'female') {
      return new RedirectCommand(router.parseUrl('/not-found'));
    }

    return { status: 'loaded', ride };
  } catch (error: unknown) {
    if (error instanceof SessionExpiredError) {
      return new RedirectCommand(router.parseUrl('/login'));
    }

    return { status: 'error', rideId: id };
  }
};
