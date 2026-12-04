import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';

export const OFFLINE_ACTION_ERROR_MESSAGE =
  'Não foi possível concluir a operação por falta de conexão com a internet.';

@Injectable({
  providedIn: 'root',
})
export class NetworkStatusService {
  private readonly destroyRef = inject(DestroyRef);
  private readonly _isOnline = signal<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );

  readonly isOnline = this._isOnline.asReadonly();
  readonly isOffline = computed(() => !this._isOnline());

  constructor() {
    if (typeof window === 'undefined') {
      return;
    }

    const handleOnline = () => this._isOnline.set(true);
    const handleOffline = () => this._isOnline.set(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    this.destroyRef.onDestroy(() => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    });
  }

  isNetworkFailure(error: unknown): boolean {
    if (this.isOffline()) {
      return true;
    }

    if (hasNetworkErrorShape(error)) {
      return true;
    }

    if (typeof error === 'object' && error !== null && 'cause' in error) {
      return hasNetworkErrorShape((error as { cause: unknown }).cause);
    }

    return false;
  }
}

function hasNetworkErrorShape(error: unknown): boolean {
  if (error instanceof TypeError && /fetch|network/i.test(error.message)) {
    return true;
  }

  return (
    typeof error === 'object' &&
    error !== null &&
    'status' in error &&
    (error as { status: unknown }).status === 0
  );
}
