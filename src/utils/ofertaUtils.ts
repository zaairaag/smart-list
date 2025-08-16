import { formatDateTime } from './formatters';

export interface OfertaExpirationInfo {
  isExpired: boolean;
  isExpiringSoon: boolean;
  timeRemaining: string | null;
  expiresAt: Date | null;
}

/**
 * Verifica se uma oferta está expirada
 */
export const isOfertaExpirada = (dataFim: string | null | undefined): boolean => {
  if (!dataFim) return false;
  return new Date(dataFim) <= new Date();
};

/**
 * Verifica se uma oferta expira nas próximas 24 horas
 */
export const isOfertaExpirandoEm24h = (dataFim: string | null | undefined): boolean => {
  if (!dataFim) return false;
  const agora = new Date();
  const fim = new Date(dataFim);
  const em24h = new Date(agora.getTime() + 24 * 60 * 60 * 1000);
  return fim > agora && fim <= em24h;
};

/**
 * Calcula o tempo restante até a expiração
 */
export const calcularTempoRestante = (dataFim: string | null | undefined): string | null => {
  if (!dataFim) return null;
  
  const agora = new Date();
  const fim = new Date(dataFim);
  const diff = fim.getTime() - agora.getTime();
  
  if (diff <= 0) return "Expirada";
  
  const dias = Math.floor(diff / (1000 * 60 * 60 * 24));
  const horas = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutos = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  
  if (dias > 0) {
    return `${dias}d ${horas}h`;
  } else if (horas > 0) {
    return `${horas}h ${minutos}m`;
  } else {
    return `${minutos}m`;
  }
};

/**
 * Obém informações completas sobre a expiração de uma oferta
 */
export const getOfertaExpirationInfo = (dataFim: string | null | undefined): OfertaExpirationInfo => {
  const isExpired = isOfertaExpirada(dataFim);
  const isExpiringSoon = !isExpired && isOfertaExpirandoEm24h(dataFim);
  const timeRemaining = calcularTempoRestante(dataFim);
  const expiresAt = dataFim ? new Date(dataFim) : null;
  
  return {
    isExpired,
    isExpiringSoon,
    timeRemaining,
    expiresAt
  };
};

/**
 * Formatar data para input datetime-local
 */
export const formatDateTimeForInput = (date: string | Date | null | undefined): string => {
  if (!date) return "";
  
  try {
    const d = new Date(date);
    if (isNaN(d.getTime())) return "";
    
    // Formato: YYYY-MM-DDTHH:MM
    return d.toISOString().slice(0, 16);
  } catch {
    return "";
  }
};

/**
 * Validar se a data/hora não está no passado
 */
export const validateFutureDateTime = (dateTime: string): boolean => {
  if (!dateTime) return true; // Data opcional é válida
  
  try {
    const inputDate = new Date(dateTime);
    const now = new Date();
    return inputDate > now;
  } catch {
    return false;
  }
};