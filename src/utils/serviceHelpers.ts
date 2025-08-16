import { ServiceResult, ServiceError, ServiceResponse } from './serviceBase';

/**
 * Helper para verificar se um ServiceResult é um sucesso
 */
export function isServiceSuccess<T>(result: ServiceResult<T>): result is ServiceResponse<T> {
  return result.error === null;
}

/**
 * Helper para verificar se um ServiceResult é um erro
 */
export function isServiceError<T>(result: ServiceResult<T>): result is ServiceError {
  return result.error !== null;
}

/**
 * Helper para extrair dados de um ServiceResult com fallback
 */
export function getServiceData<T>(result: ServiceResult<T>, fallback: T): T {
  return isServiceSuccess(result) ? result.data : fallback;
}

/**
 * Helper para extrair dados de um ServiceResult ou retornar null
 */
export function getServiceDataOrNull<T>(result: ServiceResult<T>): T | null {
  return isServiceSuccess(result) ? result.data : null;
}

/**
 * Helper para transformar ServiceResult em promise rejeitada se for erro
 */
export function unwrapServiceResult<T>(result: ServiceResult<T>): Promise<T> {
  if (isServiceSuccess(result)) {
    return Promise.resolve(result.data);
  }
  return Promise.reject(new Error(result.error.message));
}

/**
 * Helper para executar callback apenas se ServiceResult for sucesso
 */
export function onServiceSuccess<T>(
  result: ServiceResult<T>, 
  callback: (data: T) => void
): void {
  if (isServiceSuccess(result)) {
    callback(result.data);
  }
}

/**
 * Helper para executar callback apenas se ServiceResult for erro
 */
export function onServiceError<T>(
  result: ServiceResult<T>, 
  callback: (error: ServiceError['error']) => void
): void {
  if (isServiceError(result)) {
    callback(result.error);
  }
}