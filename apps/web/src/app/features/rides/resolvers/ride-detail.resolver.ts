import { inject } from '@angular/core';
import { RedirectCommand, ResolveFn, Router } from '@angular/router';
import { Ride } from '../../../core/models/ride.model';
import { User } from '../../../core/models/user.model';
import { AuthService } from '../../../core/services/auth.service';
import { NetworkStatusService } from '../../../core/services/network-status.service';
import { RideService, SessionExpiredError } from '../../../core/services/ride.service';

export type RideDetailResolution =
  | { status: 'loaded'; ride: Ride }
  | { status: 'error'; rideId: string };

export type RideDetailResult =
  | RideDetailResolution
  | { status: 'redirect'; redirectTo: '/not-found' | '/login' };

/**
 * Busca e valida a elegibilidade de uma carona para exibição de detalhes,
 * aplicando a regra RN08 (Modo Elas por Elas) e mapeando falhas para
 * redirecionamento ou estado de erro recuperável.
 */
export async function resolveRideDetail(
  id: string | null,
  rideService: Pick<RideService, 'getRideById'>,
  userGender: User['gender'] | undefined,
  isOffline = false,
): Promise<RideDetailResult> {
  if (!id) {
    return { status: 'redirect', redirectTo: '/not-found' };
  }

  try {
    const ride = await rideService.getRideById(id);
    if (!ride) {
      if (isOffline) {
        return { status: 'error', rideId: id };
      }
      return { status: 'redirect', redirectTo: '/not-found' };
    }

    if (ride.women_only && userGender !== 'female') {
      return { status: 'redirect', redirectTo: '/not-found' };
    }

    return { status: 'loaded', ride };
  } catch (error: unknown) {
    if (error instanceof SessionExpiredError) {
      return { status: 'redirect', redirectTo: '/login' };
    }

    return { status: 'error', rideId: id };
  }
}

/**
 * Resolve os detalhes da carona antes da ativação da rota `/rides/:id`.
 * Aplica proteção RN08 (Modo Elas por Elas) redirecionando para `/not-found`
 * quando a carona não existe ou é restrita ao perfil do usuário, redireciona
 * para `/login` em sessão expirada e retorna estado recuperável em falhas de rede/500.
 */
export const rideDetailResolver: ResolveFn<RideDetailResolution> = async (route) => {
  const rideService = inject(RideService);
  const authService = inject(AuthService);
  const networkStatus = inject(NetworkStatusService);
  const router = inject(Router);

  const result = await resolveRideDetail(
    route.paramMap.get('id'),
    rideService,
    authService.currentUser()?.gender,
    networkStatus.isOffline(),
  );

  if (result.status === 'redirect') {
    return new RedirectCommand(router.parseUrl(result.redirectTo));
  }

  return result;
};
