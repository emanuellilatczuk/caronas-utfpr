import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { By } from '@angular/platform-browser';
import { signal } from '@angular/core';
import { vi } from 'vitest';
import { AuthService } from '../../../../core/services/auth.service';
import { NetworkStatusService } from '../../../../core/services/network-status.service';
import { RegisterComponent } from './register.component';
import { User } from '../../../../core/models/user.model';

describe('RegisterComponent', () => {
  let component: RegisterComponent;
  let fixture: ComponentFixture<RegisterComponent>;
  let router: Router;
  let authServiceSpy: { register: ReturnType<typeof vi.fn> };
  let isOfflineSignal: ReturnType<typeof signal<boolean>>;

  const mockUser: User = {
    id: 'user-1',
    name: 'Ana UTFPR',
    email: 'ana@alunos.utfpr.edu.br',
    gender: 'female',
    created_at: new Date().toISOString(),
  };

  beforeEach(async () => {
    isOfflineSignal = signal(false);
    authServiceSpy = {
      register: vi.fn().mockResolvedValue({ user: mockUser, sessionActive: true }),
    };

    await TestBed.configureTestingModule({
      imports: [RegisterComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authServiceSpy },
        {
          provide: NetworkStatusService,
          useValue: {
            isOffline: isOfflineSignal.asReadonly(),
            isOnline: () => !isOfflineSignal(),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(RegisterComponent);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture.detectChanges();
  });

  it('deve criar o componente e inicializar com formulário limpo (CA10)', () => {
    expect(component).toBeTruthy();
    expect(component.form.pristine).toBe(true);
    expect(component.form.value.name).toBe('');
    expect(component.form.value.email).toBe('');
    expect(component.form.value.password).toBe('');
    expect(component.form.value.confirmPassword).toBe('');
    expect(component.form.value.gender).toBe('');
  });

  it('deve manter o botão de submissão desabilitado quando o formulário for inválido (CA4)', () => {
    const submitBtn = fixture.debugElement.query(By.css('button[type="submit"]')).nativeElement as HTMLButtonElement;
    expect(component.form.invalid).toBe(true);
    expect(submitBtn.disabled).toBe(true);
  });

  it('deve exibir mensagem de erro e destaque visual para e-mail não institucional (CA3)', () => {
    const emailControl = component.form.controls.email;
    emailControl.setValue('usuario@gmail.com');
    emailControl.markAsTouched();
    fixture.detectChanges();

    expect(emailControl.hasError('nonUtfprEmail')).toBe(true);
    expect(component.form.invalid).toBe(true);
    const emailInput = fixture.debugElement.query(By.css('#email')).nativeElement as HTMLInputElement;
    expect(emailInput.classList.contains('ring-perigo')).toBe(true);
    const errorEl = fixture.debugElement.query(By.css('[data-testid="error-email"]'));
    expect(errorEl).toBeTruthy();
    expect(errorEl.nativeElement.textContent).toContain('domínios institucionais da UTFPR');
  });

  it('deve exibir "A senha deve ter pelo menos 8 caracteres" para senha curta (CA4)', () => {
    const passControl = component.form.controls.password;
    passControl.setValue('1234567');
    passControl.markAsTouched();
    fixture.detectChanges();

    expect(passControl.hasError('minlength')).toBe(true);
    expect(component.form.invalid).toBe(true);
    const errorEl = fixture.debugElement.query(By.css('[data-testid="error-password"]'));
    expect(errorEl).toBeTruthy();
    expect(errorEl.nativeElement.textContent).toContain('A senha deve ter pelo menos 8 caracteres');
  });

  it('deve exibir erro quando a confirmação de senha divergir da senha (CA5)', () => {
    component.form.controls.password.setValue('senhaForte123');
    const confirmControl = component.form.controls.confirmPassword;
    confirmControl.setValue('senhaDiferente');
    confirmControl.markAsTouched();
    component.form.updateValueAndValidity();
    fixture.detectChanges();

    expect(confirmControl.hasError('passwordMismatch')).toBe(true);
    const errorEl = fixture.debugElement.query(By.css('[data-testid="error-confirmPassword"]'));
    expect(errorEl).toBeTruthy();
    expect(errorEl.nativeElement.textContent).toContain('senhas não coincidem');
  });

  it('deve habilitar o botão de submissão quando todos os campos forem válidos (CA1)', () => {
    component.form.setValue({
      name: 'Ana UTFPR',
      email: 'ana@alunos.utfpr.edu.br',
      password: 'senhaSegura123',
      confirmPassword: 'senhaSegura123',
      gender: 'female',
    });
    fixture.detectChanges();

    const submitBtn = fixture.debugElement.query(By.css('button[type="submit"]')).nativeElement as HTMLButtonElement;
    expect(component.form.valid).toBe(true);
    expect(submitBtn.disabled).toBe(false);
  });

  it('deve cadastrar com sucesso e navegar para /home quando não houver returnUrl (CA1)', async () => {
    component.form.setValue({
      name: 'Ana UTFPR',
      email: 'ana@alunos.utfpr.edu.br',
      password: 'senhaSegura123',
      confirmPassword: 'senhaSegura123',
      gender: 'female',
    });
    fixture.detectChanges();

    await component.onSubmit();

    expect(authServiceSpy.register).toHaveBeenCalledWith({
      name: 'Ana UTFPR',
      email: 'ana@alunos.utfpr.edu.br',
      password: 'senhaSegura123',
      gender: 'female',
    });
    expect(router.navigateByUrl).toHaveBeenCalledWith('/home');
  });

  it('deve cadastrar com sucesso com sessão ativa e sempre redirecionar para /home (CA1)', async () => {
    component.form.setValue({
      name: 'Ana UTFPR',
      email: 'ana@alunos.utfpr.edu.br',
      password: 'senhaSegura123',
      confirmPassword: 'senhaSegura123',
      gender: 'female',
    });
    fixture.detectChanges();

    await component.onSubmit();

    expect(router.navigateByUrl).toHaveBeenCalledWith('/home');
  });

  it('deve exibir mensagem informativa e redirecionar para /login quando sessionActive === false (CA7)', async () => {
    authServiceSpy.register.mockResolvedValue({ user: mockUser, sessionActive: false });

    component.form.setValue({
      name: 'Ana UTFPR',
      email: 'ana@alunos.utfpr.edu.br',
      password: 'senhaSegura123',
      confirmPassword: 'senhaSegura123',
      gender: 'female',
    });
    fixture.detectChanges();

    await component.onSubmit();
    fixture.detectChanges();

    const infoEl = fixture.debugElement.query(By.css('[data-testid="alert-info"]'));
    expect(infoEl).toBeTruthy();
    expect(infoEl.nativeElement.textContent).toContain('e-mail');
    expect(router.navigate).toHaveBeenCalledWith(['/login'], {
      state: { infoMessage: 'Cadastro realizado! Verifique seu e-mail para confirmar a conta.' },
    });
  });

  it('deve exibir "Este e-mail já está em uso" e limpar apenas os campos de senha (CA3)', async () => {
    authServiceSpy.register.mockRejectedValue(new Error('Este e-mail já está em uso'));

    component.form.setValue({
      name: 'Ana UTFPR',
      email: 'ana@alunos.utfpr.edu.br',
      password: 'senhaSegura123',
      confirmPassword: 'senhaSegura123',
      gender: 'female',
    });
    fixture.detectChanges();

    await component.onSubmit();
    fixture.detectChanges();

    expect(component.errorMessage()).toBe('Este e-mail já está em uso');
    const alertEl = fixture.debugElement.query(By.css('[data-testid="alert-error"]'));
    expect(alertEl).toBeTruthy();
    expect(alertEl.nativeElement.textContent).toContain('Este e-mail já está em uso');

    // Campos de senha limpos
    expect(component.form.value.password).toBe('');
    expect(component.form.value.confirmPassword).toBe('');
    // Demais dados mantidos
    expect(component.form.value.name).toBe('Ana UTFPR');
    expect(component.form.value.email).toBe('ana@alunos.utfpr.edu.br');
    expect(component.form.value.gender).toBe('female');
  });

  it('deve exibir erro de rede do Supabase e manter todos os campos preenchidos (CA14)', async () => {
    authServiceSpy.register.mockRejectedValue(
      new Error('Não foi possível conectar ao servidor de autenticação. Tente novamente.')
    );

    component.form.setValue({
      name: 'Carlos UTFPR',
      email: 'carlos@utfpr.edu.br',
      password: 'senhaSegura123',
      confirmPassword: 'senhaSegura123',
      gender: 'male',
    });
    fixture.detectChanges();

    await component.onSubmit();
    fixture.detectChanges();

    expect(component.errorMessage()).toBe(
      'Não foi possível conectar ao servidor de autenticação. Tente novamente.'
    );
    const alertEl = fixture.debugElement.query(By.css('[data-testid="alert-error"]'));
    expect(alertEl).toBeTruthy();
    expect(alertEl.nativeElement.textContent).toContain(
      'Não foi possível conectar ao servidor de autenticação. Tente novamente.'
    );

    // Todos os campos mantidos
    expect(component.form.value.name).toBe('Carlos UTFPR');
    expect(component.form.value.email).toBe('carlos@utfpr.edu.br');
    expect(component.form.value.password).toBe('senhaSegura123');
    expect(component.form.value.confirmPassword).toBe('senhaSegura123');
    expect(component.form.value.gender).toBe('male');
  });

  it('deve desabilitar o botão Cadastrar, exibir explicação visível offline e reabilitar ao reconectar (CA2, CA3)', () => {
    component.form.setValue({
      name: 'Ana UTFPR',
      email: 'ana@alunos.utfpr.edu.br',
      password: 'senhaSegura123',
      confirmPassword: 'senhaSegura123',
      gender: 'female',
    });
    fixture.detectChanges();

    const submitBtn = fixture.debugElement.query(By.css('button[type="submit"]'))
      .nativeElement as HTMLButtonElement;
    expect(submitBtn.disabled).toBe(false);
    expect(fixture.debugElement.query(By.css('[data-testid="offline-notice"]'))).toBeNull();

    isOfflineSignal.set(true);
    fixture.detectChanges();

    expect(submitBtn.disabled).toBe(true);
    const notice = fixture.debugElement.query(By.css('[data-testid="offline-notice"]'));
    expect(notice).toBeTruthy();
    expect(notice.nativeElement.textContent).toContain('Ação indisponível sem conexão com a internet.');

    isOfflineSignal.set(false);
    fixture.detectChanges();

    expect(submitBtn.disabled).toBe(false);
    expect(fixture.debugElement.query(By.css('[data-testid="offline-notice"]'))).toBeNull();
  });

  it('não deve submeter ao disparar onSubmit offline (ex.: tecla Enter) (CA2)', async () => {
    component.form.setValue({
      name: 'Ana UTFPR',
      email: 'ana@alunos.utfpr.edu.br',
      password: 'senhaSegura123',
      confirmPassword: 'senhaSegura123',
      gender: 'female',
    });
    isOfflineSignal.set(true);
    fixture.detectChanges();

    await component.onSubmit();

    expect(authServiceSpy.register).not.toHaveBeenCalled();
    expect(component.loading()).toBe(false);
  });

  it('deve encerrar loading, preservar dados e exibir mensagem de falta de conexão se a rede cair durante o cadastro (CA5)', async () => {
    let rejectRegister!: (reason?: unknown) => void;
    authServiceSpy.register.mockImplementation(
      () =>
        new Promise((_, reject) => {
          rejectRegister = reject;
        }),
    );

    component.form.setValue({
      name: 'Carlos UTFPR',
      email: 'carlos@utfpr.edu.br',
      password: 'senhaSegura123',
      confirmPassword: 'senhaSegura123',
      gender: 'male',
    });
    fixture.detectChanges();

    const submitPromise = component.onSubmit();
    fixture.detectChanges();
    expect(component.loading()).toBe(true);

    isOfflineSignal.set(true);
    rejectRegister(new TypeError('Failed to fetch'));
    await submitPromise;
    fixture.detectChanges();

    expect(component.loading()).toBe(false);
    expect(component.form.value.name).toBe('Carlos UTFPR');
    expect(component.form.value.email).toBe('carlos@utfpr.edu.br');
    expect(component.form.value.password).toBe('senhaSegura123');
    expect(component.form.value.confirmPassword).toBe('senhaSegura123');
    expect(component.form.value.gender).toBe('male');
    const alertEl = fixture.debugElement.query(By.css('[data-testid="alert-error"]'));
    expect(alertEl).toBeTruthy();
    expect(alertEl.nativeElement.textContent).toContain('conexão com a internet');
  });
});
