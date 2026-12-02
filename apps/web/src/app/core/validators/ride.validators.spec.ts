import { FormControl, FormGroup } from '@angular/forms';
import {
  futureDateTime,
  seatsRange,
  seatsWithinVehicle,
  trimmedLength,
} from './ride.validators';

describe('RideValidators', () => {
  const fixedNow = new Date('2026-12-01T12:00:00');
  const now = () => fixedNow;

  describe('futureDateTime', () => {
    it('deve rejeitar data e hora anteriores ao momento atual', () => {
      expect(futureDateTime(now)(new FormControl('2026-12-01T11:59'))).toEqual({
        pastDateTime: true,
      });
    });

    it('deve rejeitar data e hora iguais ao momento atual', () => {
      expect(futureDateTime(now)(new FormControl('2026-12-01T12:00'))).toEqual({
        pastDateTime: true,
      });
    });

    it('deve aceitar data e hora futuras', () => {
      expect(futureDateTime(now)(new FormControl('2026-12-01T12:01'))).toBeNull();
    });

    it('deve ignorar valor vazio (responsabilidade do required)', () => {
      expect(futureDateTime(now)(new FormControl(''))).toBeNull();
      expect(futureDateTime(now)(new FormControl(null))).toBeNull();
    });

    it('deve rejeitar data inválida', () => {
      expect(futureDateTime(now)(new FormControl('não é data'))).toEqual({
        pastDateTime: true,
      });
    });
  });

  describe('seatsRange', () => {
    const validator = seatsRange(1, 6);

    it('deve rejeitar 0 e 7 vagas', () => {
      expect(validator(new FormControl(0))).toEqual({ seatsOutOfRange: true });
      expect(validator(new FormControl(7))).toEqual({ seatsOutOfRange: true });
    });

    it('deve aceitar os limites 1 e 6', () => {
      expect(validator(new FormControl(1))).toBeNull();
      expect(validator(new FormControl(6))).toBeNull();
    });

    it('deve rejeitar valor não inteiro', () => {
      expect(validator(new FormControl(2.5))).toEqual({ seatsOutOfRange: true });
    });

    it('deve ignorar valor vazio', () => {
      expect(validator(new FormControl(null))).toBeNull();
      expect(validator(new FormControl(''))).toBeNull();
    });
  });

  describe('seatsWithinVehicle', () => {
    const vehicles = [
      { id: 'v1', seats: 3 },
      { id: 'v2', seats: 5 },
    ];
    const build = (vehicle_id: string | null, total_seats: number | null) =>
      new FormGroup({
        vehicle_id: new FormControl(vehicle_id),
        total_seats: new FormControl(total_seats),
      });
    const validator = seatsWithinVehicle(() => vehicles);

    it('deve rejeitar vagas acima dos assentos do veículo selecionado', () => {
      expect(validator(build('v1', 4))).toEqual({ seatsExceedVehicle: true });
    });

    it('deve aceitar vagas iguais ou abaixo dos assentos do veículo', () => {
      expect(validator(build('v1', 3))).toBeNull();
      expect(validator(build('v2', 4))).toBeNull();
    });

    it('deve ignorar quando não há veículo ou vagas informados', () => {
      expect(validator(build(null, 4))).toBeNull();
      expect(validator(build('v1', null))).toBeNull();
    });

    it('deve ignorar veículo desconhecido', () => {
      expect(validator(build('v-inexistente', 4))).toBeNull();
    });
  });

  describe('trimmedLength', () => {
    const validator = trimmedLength(3, 120);

    it('deve rejeitar texto só com espaços', () => {
      expect(validator(new FormControl('   '))).toEqual({ trimmedLength: true });
    });

    it('deve rejeitar texto com menos de 3 caracteres após trim', () => {
      expect(validator(new FormControl('  ab  '))).toEqual({ trimmedLength: true });
    });

    it('deve rejeitar texto com mais de 120 caracteres após trim', () => {
      expect(validator(new FormControl('a'.repeat(121)))).toEqual({ trimmedLength: true });
    });

    it('deve aceitar textos nos limites, ignorando espaços nas pontas', () => {
      expect(validator(new FormControl('  abc  '))).toBeNull();
      expect(validator(new FormControl('a'.repeat(120)))).toBeNull();
    });

    it('deve ignorar valor vazio', () => {
      expect(validator(new FormControl(''))).toBeNull();
      expect(validator(new FormControl(null))).toBeNull();
    });
  });
});
