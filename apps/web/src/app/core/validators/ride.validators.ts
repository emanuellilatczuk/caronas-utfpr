import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

function isEmpty(value: unknown): boolean {
  return value === null || value === undefined || value === '';
}

/**
 * Exige data e hora estritamente futuras (RN06). `now` é injetável para testes.
 */
export function futureDateTime(now: () => Date = () => new Date()): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    if (isEmpty(control.value)) {
      return null;
    }
    const time = new Date(control.value).getTime();
    if (Number.isNaN(time) || time <= now().getTime()) {
      return { pastDateTime: true };
    }
    return null;
  };
}

/**
 * Exige número inteiro de vagas entre `min` e `max` (RN07).
 */
export function seatsRange(min: number, max: number): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    if (isEmpty(control.value)) {
      return null;
    }
    const seats = Number(control.value);
    if (!Number.isInteger(seats) || seats < min || seats > max) {
      return { seatsOutOfRange: true };
    }
    return null;
  };
}

/**
 * Validador de grupo: as vagas (`total_seats`) não podem exceder os assentos
 * do veículo selecionado (`vehicle_id`) (RN04).
 */
export function seatsWithinVehicle(
  vehicles: () => ReadonlyArray<{ id: string; seats: number }>,
): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const vehicleId = group.get('vehicle_id')?.value;
    const totalSeats = group.get('total_seats')?.value;
    if (isEmpty(vehicleId) || isEmpty(totalSeats)) {
      return null;
    }
    const vehicle = vehicles().find((v) => v.id === vehicleId);
    if (!vehicle) {
      return null;
    }
    return Number(totalSeats) > vehicle.seats ? { seatsExceedVehicle: true } : null;
  };
}

/**
 * Exige texto com comprimento entre `min` e `max` após `trim()`.
 * Texto só com espaços é inválido.
 */
export function trimmedLength(min: number, max: number): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    if (isEmpty(control.value)) {
      return null;
    }
    const length = String(control.value).trim().length;
    return length < min || length > max ? { trimmedLength: true } : null;
  };
}
