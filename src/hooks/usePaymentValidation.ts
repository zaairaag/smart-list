
import { useState } from 'react';
import { useSupabaseAuth } from '@/hooks/useSupabaseAuth';

interface PaymentValidation {
  isValid: boolean;
  errors: string[];
}

interface CardData {
  number: string;
  name: string;
  expiry: string;
  cvc: string;
}

export function usePaymentValidation() {
  const { profile } = useSupabaseAuth();
  const [isValidating, setIsValidating] = useState(false);

  const validateCPF = (cpf: string): boolean => {
    const cleanCpf = cpf.replace(/\D/g, '');
    
    if (cleanCpf.length !== 11) return false;
    if (/^(\d)\1+$/.test(cleanCpf)) return false;

    let sum = 0;
    for (let i = 0; i < 9; i++) {
      sum += parseInt(cleanCpf[i]) * (10 - i);
    }
    let remainder = (sum * 10) % 11;
    if (remainder === 10 || remainder === 11) remainder = 0;
    if (remainder !== parseInt(cleanCpf[9])) return false;

    sum = 0;
    for (let i = 0; i < 10; i++) {
      sum += parseInt(cleanCpf[i]) * (11 - i);
    }
    remainder = (sum * 10) % 11;
    if (remainder === 10 || remainder === 11) remainder = 0;
    if (remainder !== parseInt(cleanCpf[10])) return false;

    return true;
  };

  const validateCardNumber = (number: string): boolean => {
    const cleanNumber = number.replace(/\s/g, '');
    if (!/^\d{13,19}$/.test(cleanNumber)) return false;

    // Luhn algorithm
    let sum = 0;
    let isEven = false;
    for (let i = cleanNumber.length - 1; i >= 0; i--) {
      let digit = parseInt(cleanNumber[i]);
      if (isEven) {
        digit *= 2;
        if (digit > 9) digit -= 9;
      }
      sum += digit;
      isEven = !isEven;
    }
    return sum % 10 === 0;
  };

  const validateExpiryDate = (expiry: string): boolean => {
    const [month, year] = expiry.split('/');
    if (!month || !year || month.length !== 2 || year.length !== 2) return false;

    const monthNum = parseInt(month);
    const yearNum = parseInt(`20${year}`);
    const currentDate = new Date();
    const currentYear = currentDate.getFullYear();
    const currentMonth = currentDate.getMonth() + 1;

    if (monthNum < 1 || monthNum > 12) return false;
    if (yearNum < currentYear || (yearNum === currentYear && monthNum < currentMonth)) return false;

    return true;
  };

  const validateCVC = (cvc: string, cardBrand?: string): boolean => {
    if (!/^\d+$/.test(cvc)) return false;
    if (cardBrand === 'amex') return cvc.length === 4;
    return cvc.length === 3;
  };

  const validateUserProfile = (): PaymentValidation => {
    const errors: string[] = [];

    if (!profile?.dados_fiscais_completos) {
      errors.push('Complete seus dados fiscais no perfil');
    }

    if (!profile?.cpf || !validateCPF(profile.cpf)) {
      errors.push('CPF inválido ou não informado');
    }

    if (!profile?.whatsapp || profile.whatsapp.length < 10) {
      errors.push('WhatsApp inválido ou não informado');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  };

  const validateCardData = (cardData: CardData, cardBrand?: string): PaymentValidation => {
    const errors: string[] = [];

    if (!cardData.number || !validateCardNumber(cardData.number)) {
      errors.push('Número do cartão inválido');
    }

    if (!cardData.name || cardData.name.trim().length < 2) {
      errors.push('Nome no cartão deve ter pelo menos 2 caracteres');
    }

    if (!cardData.expiry || !validateExpiryDate(cardData.expiry)) {
      errors.push('Data de validade inválida');
    }

    if (!cardData.cvc || !validateCVC(cardData.cvc, cardBrand)) {
      errors.push(`CVV deve ter ${cardBrand === 'amex' ? '4' : '3'} dígitos`);
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  };

  const validatePaymentFlow = async (paymentType: 'credit_card' | 'pix', cardData?: CardData, cardBrand?: string): Promise<PaymentValidation> => {
    setIsValidating(true);
    
    try {
      const profileValidation = validateUserProfile();
      if (!profileValidation.isValid) {
        return profileValidation;
      }

      if (paymentType === 'credit_card' && cardData) {
        const cardValidation = validateCardData(cardData, cardBrand);
        if (!cardValidation.isValid) {
          return cardValidation;
        }
      }

      return { isValid: true, errors: [] };
    } catch (error) {
      return {
        isValid: false,
        errors: ['Erro na validação dos dados']
      };
    } finally {
      setIsValidating(false);
    }
  };

  return {
    validateUserProfile,
    validateCardData,
    validatePaymentFlow,
    validateCPF,
    validateCardNumber,
    validateExpiryDate,
    validateCVC,
    isValidating
  };
}
