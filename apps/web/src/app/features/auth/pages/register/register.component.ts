import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Gender, RegisterData } from '../../../../core/models/user.model';
import { AuthService } from '../../../../core/services/auth.service';
import { NetworkStatusService } from '../../../../core/services/network-status.service';
import { passwordMatchValidator, utfprEmailValidator } from '../../../../core/validators/auth.validators';
import { OfflineNoticeComponent } from '../../../../shared/components/offline-notice/offline-notice.component';

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterLink, OfflineNoticeComponent],
  templateUrl: './register.component.html',
})
export class RegisterComponent {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly authService = inject(AuthService);
  private readonly networkStatus = inject(NetworkStatusService);
  private readonly router = inject(Router);

  readonly isOffline = this.networkStatus.isOffline;
  readonly loading = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);
  readonly infoMessage = signal<string | null>(null);

  readonly form = this.fb.group(
    {
      name: ['', [Validators.required]],
      email: ['', [Validators.required, utfprEmailValidator()]],
      password: ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', [Validators.required]],
      gender: ['' as Gender, [Validators.required]],
    },
    {
      validators: [passwordMatchValidator('password', 'confirmPassword')],
    }
  );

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
    const data: RegisterData = {
      name: formVal.name.trim(),
      email: formVal.email.trim(),
      password: formVal.password,
      gender: formVal.gender as Gender,
    };

    try {
      const { sessionActive } = await this.authService.register(data);
      if (!sessionActive) {
        const message = 'Cadastro realizado! Verifique seu e-mail para confirmar a conta.';
        this.infoMessage.set(message);
        await this.router.navigate(['/login'], { state: { infoMessage: message } });
        return;
      }
      await this.router.navigateByUrl('/home');
    } catch (error) {
      if (this.isNetworkFailure(error)) {
        this.errorMessage.set(
          'Não foi possível concluir a operação por falta de conexão com a internet.',
        );
        return;
      }

      const msg = error instanceof Error ? error.message : 'Erro ao realizar cadastro';
      this.errorMessage.set(msg);

      if (msg === 'Este e-mail já está em uso') {
        this.form.controls.password.reset();
        this.form.controls.confirmPassword.reset();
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
