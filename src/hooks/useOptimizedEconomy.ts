
import { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import { calculateTotalEconomyFromHook } from '@/services/economyService';
import { logger } from '@/utils/logger';
import { useDeviceDetection } from './useDeviceDetection';
import type { ItemLista } from '@/hooks/useListaCompras';

interface UseOptimizedEconomyOptions {
  itens: ItemLista[];
  economiaFromDB: number;
  onEconomyChange?: (newEconomy: number) => void;
}

export function useOptimizedEconomy({
  itens,
  economiaFromDB,
  onEconomyChange
}: UseOptimizedEconomyOptions) {
  const [economiaPreview, setEconomiaPreview] = useState<number>(0);
  const [isCalculating, setIsCalculating] = useState(false);
  const [lastCalculationTime, setLastCalculationTime] = useState<number>(0);
  
  const { isSamsungS22, isHighDensity } = useDeviceDetection();
  
  // Refs para controle rigoroso de cleanup
  const timeoutRef = useRef<NodeJS.Timeout>();
  const loadingTimeoutRef = useRef<NodeJS.Timeout>();
  const isMountedRef = useRef<boolean>(true);
  const currentCalculationId = useRef<number>(0);

  // Ajustar debounce baseado no dispositivo
  const getDebounceTime = useCallback(() => {
    if (isSamsungS22) return 300;
    if (isHighDensity) return 200;
    return 50;
  }, [isSamsungS22, isHighDensity]);

  // Função para cleanup completo de todos os recursos
  const cleanupResources = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = undefined;
    }
    if (loadingTimeoutRef.current) {
      clearTimeout(loadingTimeoutRef.current);
      loadingTimeoutRef.current = undefined;
    }
    currentCalculationId.current++;
    setIsCalculating(false);
  }, []);

  // Função otimizada para calcular economia com cleanup rigoroso
  const calculateEconomyOptimized = useCallback((novosItens: ItemLista[]) => {
    if (!isMountedRef.current) return economiaPreview;

    // Limpar recursos existentes
    cleanupResources();
    
    const calculationId = ++currentCalculationId.current;
    const startTime = performance.now();
    setIsCalculating(true);

    const debounceTime = getDebounceTime();

    timeoutRef.current = setTimeout(() => {
      // Verificar se ainda é o cálculo mais recente e se o componente está montado
      if (calculationId !== currentCalculationId.current || !isMountedRef.current) {
        return;
      }

      try {
        const economiaCalculada = calculateTotalEconomyFromHook(novosItens);
        
        // Verificar novamente antes de atualizar o estado
        if (calculationId === currentCalculationId.current && isMountedRef.current) {
          setEconomiaPreview(economiaCalculada);
          
          const calculationTime = performance.now() - startTime;
          setLastCalculationTime(calculationTime);
          
          logger.economy.calculation('Economia calculada', {
            economia: economiaCalculada,
            tempoCalculo: `${calculationTime.toFixed(2)}ms`,
            itensCount: novosItens.length,
            calculationId
          });

          // Notificar mudança se callback fornecido e ainda válido
          if (onEconomyChange && isMountedRef.current) {
            onEconomyChange(economiaCalculada);
          }
        }

      } catch (error) {
        if (isMountedRef.current) {
          logger.economy.error('Erro ao calcular economia', error);
          setEconomiaPreview(0);
        }
      } finally {
        // Remover loading com controle de validade
        const loadingDelay = isSamsungS22 ? 150 : 100;
        loadingTimeoutRef.current = setTimeout(() => {
          if (calculationId === currentCalculationId.current && isMountedRef.current) {
            setIsCalculating(false);
          }
        }, loadingDelay);
      }
    }, debounceTime);

    return economiaPreview;
  }, [onEconomyChange, getDebounceTime, isSamsungS22, isHighDensity, economiaPreview, cleanupResources]);

  // Cleanup rigoroso ao desmontar ou mudar rota
  useEffect(() => {
    isMountedRef.current = true;
    
    return () => {
      isMountedRef.current = false;
      cleanupResources();
      setEconomiaPreview(0);
      logger.debug('useOptimizedEconomy desmontado - cleanup completo');
    };
  }, [cleanupResources]);

  // Recalcular quando itens mudarem com validação
  useEffect(() => {
    if (!isMountedRef.current) return;

    if (itens.length === 0) {
      cleanupResources();
      setEconomiaPreview(0);
      return;
    }

    calculateEconomyOptimized(itens);
  }, [itens, calculateEconomyOptimized, cleanupResources]);

  // Resetar preview quando economia do DB mudar
  useEffect(() => {
    if (!isMountedRef.current) return;

    if (economiaFromDB > 0 && economiaPreview !== economiaFromDB) {
      cleanupResources();
      setEconomiaPreview(economiaFromDB);
    }
  }, [economiaFromDB, economiaPreview, cleanupResources]);

  // Valor final da economia com fallback seguro
  const economiaFinal = useMemo(() => {
    if (!isMountedRef.current) return 0;
    
    if (economiaFromDB > 0) {
      return economiaFromDB;
    }
    if (economiaPreview > 0) {
      return economiaPreview;
    }
    
    // Fallback seguro sem side effects
    try {
      return calculateTotalEconomyFromHook(itens);
    } catch (error) {
      logger.economy.error('Erro no cálculo de fallback', error);
      return 0;
    }
  }, [economiaFromDB, economiaPreview, itens]);

  // Métricas de performance
  const performanceMetrics = useMemo(() => ({
    lastCalculationTime,
    isCalculating,
    hasPreview: economiaPreview > 0,
    hasDBValue: economiaFromDB > 0,
    itemsCount: itens.length,
    deviceInfo: { isSamsungS22, isHighDensity },
    isMounted: isMountedRef.current
  }), [lastCalculationTime, isCalculating, economiaPreview, economiaFromDB, itens.length, isSamsungS22, isHighDensity]);

  return {
    economia: economiaFinal,
    economiaPreview,
    isCalculating,
    calculateEconomyOptimized,
    performanceMetrics,
    // Função para forçar recálculo com validação
    forceRecalculate: () => {
      if (isMountedRef.current) {
        calculateEconomyOptimized(itens);
      }
    },
    // Função para cleanup manual
    cleanup: cleanupResources
  };
}
