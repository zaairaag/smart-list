
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { usePaymentValidation } from '@/hooks/usePaymentValidation';

// Mock do hook useSupabaseAuth
const mockProfile = {
  dados_fiscais_completos: true,
  cpf: '12345678901',
  whatsapp: '11987654321'
};

vi.mock('@/hooks/useSupabaseAuth', () => ({
  useSupabaseAuth: () => ({
    profile: mockProfile
  })
}));

describe('Payment Validation', () => {
  let paymentValidation: any;

  beforeEach(() => {
    const { result } = renderHook(() => usePaymentValidation());
    paymentValidation = result.current;
  });

  describe('CPF Validation', () => {
    it('should validate a correct CPF', () => {
      expect(paymentValidation.validateCPF('11144477735')).toBe(true);
    });

    it('should invalidate an incorrect CPF', () => {
      expect(paymentValidation.validateCPF('12345678901')).toBe(false);
    });

    it('should invalidate CPF with all same digits', () => {
      expect(paymentValidation.validateCPF('11111111111')).toBe(false);
    });

    it('should invalidate CPF with wrong length', () => {
      expect(paymentValidation.validateCPF('123456789')).toBe(false);
    });
  });

  describe('Card Number Validation', () => {
    it('should validate a correct Visa card', () => {
      expect(paymentValidation.validateCardNumber('4532015112830366')).toBe(true);
    });

    it('should validate a correct Mastercard', () => {
      expect(paymentValidation.validateCardNumber('5555555555554444')).toBe(true);
    });

    it('should invalidate an incorrect card number', () => {
      expect(paymentValidation.validateCardNumber('1234567890123456')).toBe(false);
    });

    it('should invalidate card number with wrong length', () => {
      expect(paymentValidation.validateCardNumber('123456')).toBe(false);
    });
  });

  describe('Expiry Date Validation', () => {
    it('should validate a future date', () => {
      const futureDate = new Date();
      futureDate.setFullYear(futureDate.getFullYear() + 2);
      const year = futureDate.getFullYear().toString().slice(-2);
      const month = (futureDate.getMonth() + 1).toString().padStart(2, '0');
      
      expect(paymentValidation.validateExpiryDate(`${month}/${year}`)).toBe(true);
    });

    it('should invalidate a past date', () => {
      expect(paymentValidation.validateExpiryDate('01/20')).toBe(false);
    });

    it('should invalidate invalid month', () => {
      expect(paymentValidation.validateExpiryDate('13/30')).toBe(false);
    });

    it('should invalidate wrong format', () => {
      expect(paymentValidation.validateExpiryDate('1/30')).toBe(false);
    });
  });

  describe('CVC Validation', () => {
    it('should validate 3-digit CVC for regular cards', () => {
      expect(paymentValidation.validateCVC('123')).toBe(true);
    });

    it('should validate 4-digit CVC for Amex', () => {
      expect(paymentValidation.validateCVC('1234', 'amex')).toBe(true);
    });

    it('should invalidate wrong length CVC', () => {
      expect(paymentValidation.validateCVC('12')).toBe(false);
    });

    it('should invalidate non-numeric CVC', () => {
      expect(paymentValidation.validateCVC('abc')).toBe(false);
    });
  });

  describe('Card Data Validation', () => {
    it('should validate complete correct card data', () => {
      const cardData = {
        number: '4532015112830366',
        name: 'JOAO SILVA',
        expiry: '12/30',
        cvc: '123'
      };

      const result = paymentValidation.validateCardData(cardData);
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should invalidate incomplete card data', () => {
      const cardData = {
        number: '',
        name: '',
        expiry: '',
        cvc: ''
      };

      const result = paymentValidation.validateCardData(cardData);
      expect(result.isValid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });
  });
});
