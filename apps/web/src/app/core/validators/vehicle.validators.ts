import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

const OLD_PLATE_REGEX = /^[A-Z]{3}[0-9]{4}$/;
const MERCOSUL_PLATE_REGEX = /^[A-Z]{3}[0-9][A-Z][0-9]{2}$/;

/**
 * Normaliza a placa removendo espaços e hífens e convertendo para maiúsculas.
 */
export function normalizePlate(value: string): string {
  return value.replace(/[\s-]+/g, '').toUpperCase();
}

/**
 * Valida placa brasileira no padrão antigo (AAA0000 / AAA-0000) ou Mercosul (AAA0A00) após normalização.
 */
export function plateValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value = control.value;

    if (!value || typeof value !== 'string' || value.trim() === '') {
      return null;
    }

    const normalized = normalizePlate(value);
    const isValid = OLD_PLATE_REGEX.test(normalized) || MERCOSUL_PLATE_REGEX.test(normalized);

    return isValid ? null : { invalidPlate: true };
  };
}

/**
 * Valida quantidade de vagas disponíveis do veículo (inteiro entre 1 e 6).
 */
export function seatsValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value = control.value;

    if (value === null || value === undefined || value === '') {
      return null;
    }

    const seats = Number(value);
    const isValid = Number.isInteger(seats) && seats >= 1 && seats <= 6;

    return isValid ? null : { invalidSeats: true };
  };
}
