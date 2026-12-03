import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { LoginCredentials } from '../../../../core/models/user.model';
import { AuthService } from '../../../../core/services/auth.service';
import { NetworkStatusService } from '../../../../core/services/network-status.service';
import { utfprEmailValidator } from '../../../../core/validators/auth.validators';
import { OfflineNoticeComponent } from '../../../../shared/components/offline-notice/offline-notice.component';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink, OfflineNoticeComponent],
  templateUrl: './login.component.html',
})
export class LoginComponent {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly authService = inject(AuthService);
  private readonly networkStatus = inject(NetworkStatusService);
  private readonly router = inject(Router);

  readonly isOffline = this.networkStatus.isOffline;
  readonly loading = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);
  readonly infoMessage = signal<string | null>(this.readInitialInfoMessage());
  readonly showPassword = signal<boolean>(false);

  private readInitialInfoMessage(): string | null {
    const navState = this.router.currentNavigation()?.extras.state as
      | { infoMessage?: unknown }
      | undefined;
    const historyState =
      typeof history !== 'undefined' ? (history.state as { infoMessage?: unknown } | null) : null;
    const raw = navState?.infoMessage ?? historyState?.infoMessage;
    return typeof raw === 'string' && raw.length > 0 ? raw : null;
  }

  togglePasswordVisibility(): void {
    this.showPassword.update((val) => !val);
  }

  readonly form = this.fb.group({
    email: ['', [Validators.required, utfprEmailValidator()]],
    password: ['', [Validators.required]],
  });

  async onSubmit(): Promise<void> {
    if (this.isOffline() || this.loading()) {
      return;
    }

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.errorMessage.set(null);
    this.infoMessage.set(null);

    const formVal = this.form.getRawValue();
    const credentials: LoginCredentials = {
      email: formVal.email.trim(),
      password: formVal.password,
    };

    try {
      await this.authService.login(credentials);
      await this.router.navigateByUrl('/home');
    } catch (error) {
      if (this.isNetworkFailure(error)) {
        this.errorMessage.set(
          'Não foi possível concluir a operação por falta de conexão com a internet.',
        );
        return;
      }

      const msg = error instanceof Error ? error.message : 'Erro ao realizar login';
      this.errorMessage.set(msg);

      if (msg === 'E-mail ou senha inválidos') {
        this.form.controls.password.reset();
      }
    } finally {
      this.loading.set(false);
    }
  }

  private isNetworkFailure(error: unknown): boolean {
    if (this.isOffline()) {
      return true;
    }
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
}
