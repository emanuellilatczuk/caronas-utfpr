import { FormControl, FormGroup, Validators } from '@angular/forms';
import { normalizePlate, plateValidator, seatsValidator } from './vehicle.validators';

describe('VehicleValidators', () => {
  describe('normalizePlate', () => {
    it('deve remover espaços e hífens e converter para maiúsculas', () => {
      expect(normalizePlate('abc-1234')).toBe('ABC1234');
      expect(normalizePlate(' abc 1d23 ')).toBe('ABC1D23');
      expect(normalizePlate('ab-c 12-34')).toBe('ABC1234');
    });

    it('deve retornar string vazia quando receber apenas espaços ou hífens', () => {
      expect(normalizePlate('')).toBe('');
      expect(normalizePlate('  -  ')).toBe('');
    });
  });

  describe('plateValidator', () => {
    it('deve aceitar placa no padrão antigo (AAA0000 e AAA-0000)', () => {
      expect(plateValidator()(new FormControl('AAA0000'))).toBeNull();
      expect(plateValidator()(new FormControl('AAA-0000'))).toBeNull();
      expect(plateValidator()(new FormControl(' abc-1234 '))).toBeNull();
    });

    it('deve aceitar placa no padrão Mercosul (AAA0A00)', () => {
      expect(plateValidator()(new FormControl('AAA0A00'))).toBeNull();
      expect(plateValidator()(new FormControl('abc1d23'))).toBeNull();
      expect(plateValidator()(new FormControl('ABC-1D23'))).toBeNull();
    });

    it('deve rejeitar formatos inválidos retornando { invalidPlate: true }', () => {
      const invalidPlates = [
        '1234567',
        'AA0000',
        'AAAA000',
        'AAA00A0',
        'AAA00000',
        'ABC123',
        'AB12345',
        'AAA@000',
      ];

      for (const plate of invalidPlates) {
        const control = new FormControl(plate);
        expect(plateValidator()(control)).toEqual({ invalidPlate: true });
      }
    });

    it('deve retornar null para valor vazio (deixando obrigatoriedade para Validators.required)', () => {
      expect(plateValidator()(new FormControl(''))).toBeNull();
      expect(plateValidator()(new FormControl(null))).toBeNull();
    });
  });

  describe('seatsValidator', () => {
    it('deve aceitar valores inteiros de 1 a 6', () => {
      for (let seats = 1; seats <= 6; seats++) {
        expect(seatsValidator()(new FormControl(seats))).toBeNull();
      }
    });

    it('deve rejeitar vagas fora da faixa de 1 a 6 ou não inteiras', () => {
      const invalidSeats = [0, -1, 7, 10, 2.5];

      for (const seats of invalidSeats) {
        expect(seatsValidator()(new FormControl(seats))).toEqual({ invalidSeats: true });
      }
    });

    it('deve retornar null para valor vazio (deixando obrigatoriedade para Validators.required)', () => {
      expect(seatsValidator()(new FormControl(null))).toBeNull();
      expect(seatsValidator()(new FormControl(''))).toBeNull();
    });
  });

  describe('validação de campos obrigatórios do veículo (CA7)', () => {
    it('deve invalidar formulário quando campos obrigatórios forem omitidos e validar quando preenchidos corretamente', () => {
      const form = new FormGroup({
        brand_model: new FormControl('', [Validators.required]),
        color: new FormControl('', [Validators.required]),
        plate: new FormControl('', [Validators.required, plateValidator()]),
        seats: new FormControl<number | null>(null, [Validators.required, seatsValidator()]),
      });

      expect(form.invalid).toBe(true);
      expect(form.get('brand_model')?.hasError('required')).toBe(true);
      expect(form.get('color')?.hasError('required')).toBe(true);
      expect(form.get('plate')?.hasError('required')).toBe(true);
      expect(form.get('seats')?.hasError('required')).toBe(true);

      form.setValue({
        brand_model: 'Fiat Uno',
        color: 'Prata',
        plate: 'ABC-1D23',
        seats: 4,
      });

      expect(form.valid).toBe(true);
    });
  });
});
