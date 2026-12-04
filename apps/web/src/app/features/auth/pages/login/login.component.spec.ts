import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { By } from '@angular/platform-browser';
import { signal } from '@angular/core';
import { vi } from 'vitest';
import { AuthService } from '../../../../core/services/auth.service';
import { NetworkStatusService } from '../../../../core/services/network-status.service';
import { LoginComponent } from './login.component';
import { User } from '../../../../core/models/user.model';

describe('LoginComponent', () => {
  let component: LoginComponent;
  let fixture: ComponentFixture<LoginComponent>;
  let router: Router;
  let authServiceSpy: { login: ReturnType<typeof vi.fn> };
  let isOfflineSignal: ReturnType<typeof signal<boolean>>;

  const mockUser: User = {
    id: 'user-login-1',
    name: 'Estudante Teste',
    email: 'estudante@alunos.utfpr.edu.br',
    gender: 'male',
    created_at: new Date().toISOString(),
  };

  beforeEach(async () => {
    isOfflineSignal = signal(false);
    authServiceSpy = {
      login: vi.fn().mockResolvedValue(mockUser),
    };

    await TestBed.configureTestingModule({
      imports: [LoginComponent],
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

    fixture = TestBed.createComponent(LoginComponent);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    fixture.detectChanges();
  });

  afterEach(() => {
    history.replaceState(null, '');
  });

  it('deve inicializar com formulário limpo', () => {
    expect(component).toBeTruthy();
    expect(component.form.value.email).toBe('');
    expect(component.form.value.password).toBe('');
    expect(component.form.pristine).toBe(true);
  });

  it('deve manter o botão "Entrar" desabilitado enquanto o formulário for inválido', () => {
    const submitBtn = fixture.debugElement.query(By.css('button[type="submit"]')).nativeElement as HTMLButtonElement;
    expect(component.form.invalid).toBe(true);
    expect(submitBtn.disabled).toBe(true);
  });

  it('deve exibir mensagem de erro sob o campo de e-mail quando inválido e tocado (CA3)', async () => {
    const emailControl = component.form.controls.email;
    emailControl.setValue('invalido@gmail.com');
    emailControl.markAsTouched();
    component.form.controls.password.setValue('minhaSenha123');
    fixture.detectChanges();

    expect(emailControl.hasError('nonUtfprEmail')).toBe(true);
    expect(component.form.invalid).toBe(true);

    const emailInput = fixture.debugElement.query(By.css('#email')).nativeElement as HTMLInputElement;
    expect(emailInput.classList.contains('ring-2')).toBe(true);
    expect(emailInput.classList.contains('ring-perigo')).toBe(true);

    const errorEl = fixture.debugElement.query(By.css('[data-testid="error-email"]'));
    expect(errorEl).toBeTruthy();
    expect(errorEl.nativeElement.textContent).toContain('domínios institucionais da UTFPR');

    await component.onSubmit();
    expect(authServiceSpy.login).not.toHaveBeenCalled();
  });

  it('deve exibir mensagem informativa recebida via navigation state na inicialização (CA7)', () => {
    const expectedMessage = 'Cadastro realizado! Verifique seu e-mail para confirmar a conta.';
    history.replaceState({ infoMessage: expectedMessage }, '');

    const navFixture = TestBed.createComponent(LoginComponent);
    navFixture.detectChanges();

    const alertInfo = navFixture.debugElement.query(By.css('[data-testid="alert-info"]'));
    expect(alertInfo).toBeTruthy();
    expect(alertInfo.nativeElement.textContent).toContain(expectedMessage);
  });

  it('deve habilitar o botão de login quando e-mail institucional e senha forem preenchidos', () => {
    component.form.setValue({
      email: 'estudante@alunos.utfpr.edu.br',
      password: 'minhaSenha123',
    });
    fixture.detectChanges();

    const submitBtn = fixture.debugElement.query(By.css('button[type="submit"]')).nativeElement as HTMLButtonElement;
    expect(component.form.valid).toBe(true);
    expect(submitBtn.disabled).toBe(false);
  });

  it('deve autenticar com sucesso e navegar para /home quando não houver returnUrl (CA2)', async () => {
    component.form.setValue({
      email: 'estudante@alunos.utfpr.edu.br',
      password: 'minhaSenha123',
    });
    fixture.detectChanges();

    await component.onSubmit();

    expect(authServiceSpy.login).toHaveBeenCalledWith({
      email: 'estudante@alunos.utfpr.edu.br',
      password: 'minhaSenha123',
    });
    expect(router.navigateByUrl).toHaveBeenCalledWith('/home');
  });

  it('deve autenticar com sucesso e sempre redirecionar para /home (CA2)', async () => {
    component.form.setValue({
      email: 'estudante@alunos.utfpr.edu.br',
      password: 'minhaSenha123',
    });
    fixture.detectChanges();

    await component.onSubmit();

    expect(router.navigateByUrl).toHaveBeenCalledWith('/home');
  });

  it('deve exibir mensagem opaca "E-mail ou senha inválidos" em falhas de credenciais (CA6 / RN03)', async () => {
    authServiceSpy.login.mockRejectedValue(new Error('E-mail ou senha inválidos'));

    component.form.setValue({
      email: 'estudante@alunos.utfpr.edu.br',
      password: 'senhaIncorreta',
    });
    fixture.detectChanges();

    await component.onSubmit();
    fixture.detectChanges();

    expect(component.errorMessage()).toBe('E-mail ou senha inválidos');
    const alertEl = fixture.debugElement.query(By.css('[data-testid="alert-error"]'));
    expect(alertEl).toBeTruthy();
    expect(alertEl.nativeElement.textContent).toContain('E-mail ou senha inválidos');

    // Limpa o campo de senha por segurança, mantém o e-mail
    expect(component.form.value.password).toBe('');
    expect(component.form.value.email).toBe('estudante@alunos.utfpr.edu.br');
  });

  it('deve exibir erro de rede do Supabase mantendo todos os campos preenchidos (CA14)', async () => {
    authServiceSpy.login.mockRejectedValue(
      new Error('Não foi possível conectar ao servidor de autenticação. Tente novamente.')
    );

    component.form.setValue({
      email: 'servidor@utfpr.edu.br',
      password: 'minhaSenha123',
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

    // Preserva campos para nova tentativa
    expect(component.form.value.email).toBe('servidor@utfpr.edu.br');
    expect(component.form.value.password).toBe('minhaSenha123');
  });

  it('deve desabilitar o botão Entrar, exibir explicação visível offline e reabilitar ao reconectar (CA2, CA3)', () => {
    component.form.setValue({
      email: 'estudante@alunos.utfpr.edu.br',
      password: 'minhaSenha123',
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
      email: 'estudante@alunos.utfpr.edu.br',
      password: 'minhaSenha123',
    });
    isOfflineSignal.set(true);
    fixture.detectChanges();

    await component.onSubmit();

    expect(authServiceSpy.login).not.toHaveBeenCalled();
    expect(component.loading()).toBe(false);
  });

  it('deve encerrar loading, preservar dados e exibir mensagem de falta de conexão se a rede cair durante o login (CA5)', async () => {
    let rejectLogin!: (reason?: unknown) => void;
    authServiceSpy.login.mockImplementation(
      () =>
        new Promise((_, reject) => {
          rejectLogin = reject;
        }),
    );

    component.form.setValue({
      email: 'estudante@alunos.utfpr.edu.br',
      password: 'minhaSenha123',
    });
    fixture.detectChanges();

    const submitPromise = component.onSubmit();
    fixture.detectChanges();
    expect(component.loading()).toBe(true);

    isOfflineSignal.set(true);
    rejectLogin(new TypeError('Failed to fetch'));
    await submitPromise;
    fixture.detectChanges();

    expect(component.loading()).toBe(false);
    expect(component.form.value.email).toBe('estudante@alunos.utfpr.edu.br');
    expect(component.form.value.password).toBe('minhaSenha123');
    const alertEl = fixture.debugElement.query(By.css('[data-testid="alert-error"]'));
    expect(alertEl).toBeTruthy();
    expect(alertEl.nativeElement.textContent).toContain('conexão com a internet');
  });
});
