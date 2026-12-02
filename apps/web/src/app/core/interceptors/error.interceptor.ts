import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from '../services/auth.service';

const NETWORK_ERROR_MESSAGE =
  'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.';
const SERVER_ERROR_MESSAGE =
  'O servidor está temporariamente indisponível. Tente novamente em instantes.';

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  return next(req).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse) {
        if (error.status === 401 && req.url.startsWith(environment.supabaseUrl)) {
          void authService.logout().finally(() => {
            void router.navigate(['/login']);
          });
          return throwError(() => error);
        }

        if (error.status === 0) {
          return throwError(() => new Error(NETWORK_ERROR_MESSAGE, { cause: error }));
        }

        if (error.status >= 500 && error.status < 600) {
          return throwError(() => new Error(SERVER_ERROR_MESSAGE, { cause: error }));
        }
      }

      return throwError(() => error);
    }),
  );
};
