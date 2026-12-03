import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import type { Session, User as SupabaseUser } from '@supabase/supabase-js';
import { Gender, LoginCredentials, RegisterData, User } from '../models/user.model';
import { OfflineCacheService } from './offline-cache.service';
import { SupabaseService } from './supabase.service';

const NETWORK_ERROR_MESSAGE =
  'Não foi possível conectar ao servidor de autenticação. Tente novamente.';
const INVALID_CREDENTIALS_MESSAGE = 'E-mail ou senha inválidos';
const EMAIL_ALREADY_IN_USE_MESSAGE = 'Este e-mail já está em uso';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly supabase = inject(SupabaseService);
  private readonly offlineCache = inject(OfflineCacheService);
  private readonly destroyRef = inject(DestroyRef);

  readonly currentUser = signal<User | null>(null);
  readonly accessToken = signal<string | null>(null);
  readonly isAuthenticated = computed(() => !!this.currentUser());

  private readonly sessionRestorationPromise: Promise<void>;

  constructor() {
    const {
      data: { subscription },
    } = this.supabase.client.auth.onAuthStateChange((_event, session) => {
      this.syncSession(session);
    });

    this.destroyRef.onDestroy(() => {
      subscription.unsubscribe();
    });

    this.sessionRestorationPromise = this.restoreInitialSession();
  }

  ensureSessionRestored(): Promise<void> {
    return this.sessionRestorationPromise;
  }

  async register(data: RegisterData): Promise<{ user: User; sessionActive: boolean }> {
    try {
      const { data: authData, error } = await this.supabase.client.auth.signUp({
        email: data.email,
        password: data.password,
        options: {
          data: {
            name: data.name,
            gender: data.gender,
          },
        },
      });

      if (error) {
        throw error;
      }

      if (!authData.user) {
        throw new Error(NETWORK_ERROR_MESSAGE);
      }

      if (authData.session) {
        this.syncSession(authData.session);
      }

      return {
        user: this.mapSupabaseUser(authData.user),
        sessionActive: !!authData.session,
      };
    } catch (error) {
      this.translateAndThrow(error);
    }
  }

  async login(credentials: LoginCredentials): Promise<User> {
    try {
      const { data: authData, error } = await this.supabase.client.auth.signInWithPassword({
        email: credentials.email,
        password: credentials.password,
      });

      if (error) {
        throw error;
      }

      if (!authData.user || !authData.session) {
        throw new Error(INVALID_CREDENTIALS_MESSAGE);
      }

      this.syncSession(authData.session);
      return this.mapSupabaseUser(authData.user);
    } catch (error) {
      this.translateAndThrow(error);
    }
  }

  async logout(): Promise<void> {
    try {
      await this.supabase.client.auth.signOut();
    } finally {
      this.offlineCache.clearAll();
      this.syncSession(null);
    }
  }

  private async restoreInitialSession(): Promise<void> {
    try {
      const { data } = await this.supabase.client.auth.getSession();
      this.syncSession(data.session ?? null);
    } catch {
      this.syncSession(null);
    }
  }

  private syncSession(session: Session | null): void {
    if (session?.user) {
      this.currentUser.set(this.mapSupabaseUser(session.user));
      this.accessToken.set(session.access_token);
      return;
    }

    this.currentUser.set(null);
    this.accessToken.set(null);
  }

  private mapSupabaseUser(supabaseUser: SupabaseUser): User {
    const metadata = supabaseUser.user_metadata ?? {};
    const rawGender = metadata['gender'];
    const gender: Gender =
      rawGender === 'female' || rawGender === 'male' || rawGender === 'other'
        ? rawGender
        : 'other';

    return {
      id: supabaseUser.id,
      name: typeof metadata['name'] === 'string' ? metadata['name'] : '',
      email: supabaseUser.email ?? '',
      gender,
      avatar_url: typeof metadata['avatar_url'] === 'string' ? metadata['avatar_url'] : undefined,
      created_at: supabaseUser.created_at,
    };
  }

  private translateAndThrow(error: unknown): never {
    if (
      error instanceof Error &&
      (error.message === NETWORK_ERROR_MESSAGE ||
        error.message === INVALID_CREDENTIALS_MESSAGE ||
        error.message === EMAIL_ALREADY_IN_USE_MESSAGE)
    ) {
      throw error;
    }

    const errObj = (typeof error === 'object' && error !== null ? error : {}) as {
      name?: string;
      message?: string;
      status?: number;
      code?: string;
    };
    const message = (errObj.message ?? '').toLowerCase();
    const code = (errObj.code ?? '').toLowerCase();

    if (
      errObj.name === 'AuthRetryableFetchError' ||
      errObj.status === 0 ||
      error instanceof TypeError ||
      message.includes('failed to fetch') ||
      message.includes('fetch failed') ||
      message.includes('networkerror') ||
      message.includes('network request failed') ||
      message.includes('timeout') ||
      message.includes('load failed')
    ) {
      throw new Error(NETWORK_ERROR_MESSAGE);
    }

    if (code === 'invalid_credentials' || message.includes('invalid login credentials')) {
      throw new Error(INVALID_CREDENTIALS_MESSAGE);
    }

    if (
      code === 'user_already_exists' ||
      code === 'email_exists' ||
      message.includes('already registered') ||
      message.includes('already exists')
    ) {
      throw new Error(EMAIL_ALREADY_IN_USE_MESSAGE);
    }

    if (error instanceof Error) {
      throw error;
    }

    throw new Error(errObj.message || 'Erro de autenticação');
  }
}
