
import { logger } from '@/utils/logger';

/**
 * Gera uma key única e estável para items de lista
 */
export function generateStableKey(
  item: any, 
  index: number, 
  prefix: string = 'item'
): string {
  // Tentar usar ID primeiro
  if (item?.id && typeof item.id === 'string') {
    return `${prefix}-${item.id}`;
  }
  
  // Se não tem ID, usar uma combinação de propriedades
  if (item?.nome || item?.name) {
    const name = item.nome || item.name;
    return `${prefix}-${name.replace(/\s+/g, '-').toLowerCase()}-${index}`;
  }
  
  // Fallback para index (menos ideal)
  logger.warn('Usando index como key - considere adicionar IDs únicos', { 
    item, 
    prefix 
  });
  return `${prefix}-${index}`;
}

/**
 * Valida se todas as keys em uma lista são únicas
 */
export function validateUniqueKeys(
  keys: string[], 
  context: string = 'lista'
): boolean {
  const uniqueKeys = new Set(keys);
  const hasUniqueKeys = uniqueKeys.size === keys.length;
  
  if (!hasUniqueKeys) {
    logger.error('Keys duplicadas detectadas', { 
      context,
      totalKeys: keys.length,
      uniqueKeys: uniqueKeys.size,
      duplicates: keys.filter((key, index) => keys.indexOf(key) !== index)
    });
  }
  
  return hasUniqueKeys;
}

/**
 * Hook para debugging de keys em desenvolvimento
 */
export function useKeyDebugging(keys: string[], context: string) {
  if (import.meta.env.DEV) {
    React.useEffect(() => {
      validateUniqueKeys(keys, context);
    }, [keys, context]);
  }
}

// Re-export React para o hook
import React from 'react';
