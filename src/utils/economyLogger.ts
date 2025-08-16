
import { logger } from './logger';

interface EconomyOperationMetrics {
  operation: string;
  startTime: number;
  endTime?: number;
  itemsCount?: number;
  economyAmount?: number;
  source: 'local' | 'database' | 'preview';
  success: boolean;
  error?: any;
}

class EconomyLogger {
  private operations: Map<string, EconomyOperationMetrics> = new Map();
  private operationCounter = 0;

  startOperation(operation: string, data?: any): string {
    const operationId = `${operation}_${++this.operationCounter}`;
    
    this.operations.set(operationId, {
      operation,
      startTime: performance.now(),
      source: 'local',
      success: false,
      ...data
    });

    logger.economy.calculation(`🟡 Iniciando operação: ${operation}`, {
      operationId,
      ...data
    });

    return operationId;
  }

  endOperation(operationId: string, result?: any) {
    const operation = this.operations.get(operationId);
    if (!operation) return;

    operation.endTime = performance.now();
    operation.success = true;

    const duration = operation.endTime - operation.startTime;
    const metrics = {
      operationId,
      operation: operation.operation,
      duration: `${duration.toFixed(2)}ms`,
      ...result
    };

    // Log com diferentes níveis baseado na performance
    if (duration > 500) {
      logger.economy.error(`🔴 Operação lenta: ${operation.operation}`, metrics);
    } else if (duration > 200) {
      logger.economy.calculation(`🟠 Operação moderada: ${operation.operation}`, metrics);
    } else {
      logger.economy.result(`🟢 Operação rápida: ${operation.operation}`, metrics);
    }

    this.operations.delete(operationId);
  }

  failOperation(operationId: string, error: any) {
    const operation = this.operations.get(operationId);
    if (!operation) return;

    operation.endTime = performance.now();
    operation.success = false;
    operation.error = error;

    const duration = operation.endTime - operation.startTime;
    
    logger.economy.error(`❌ Operação falhou: ${operation.operation}`, {
      operationId,
      duration: `${duration.toFixed(2)}ms`,
      error: error?.message || error
    });

    this.operations.delete(operationId);
  }

  logEconomyUpdate(source: 'local' | 'database' | 'preview', data: {
    previousEconomy: number;
    newEconomy: number;
    itemsCount: number;
    calculationTime?: number;
  }) {
    const improvement = data.newEconomy - data.previousEconomy;
    const emoji = improvement > 0 ? '📈' : improvement < 0 ? '📉' : '➡️';
    
    logger.economy.result(`${emoji} Economia atualizada [${source.toUpperCase()}]`, {
      economiaAnterior: data.previousEconomy.toFixed(2),
      economiaAtual: data.newEconomy.toFixed(2),
      diferenca: improvement.toFixed(2),
      itens: data.itemsCount,
      tempo: data.calculationTime ? `${data.calculationTime.toFixed(2)}ms` : undefined
    });
  }

  logPerformanceStats() {
    const activeOperations = Array.from(this.operations.values());
    const longRunningOps = activeOperations.filter(op => 
      performance.now() - op.startTime > 1000
    );

    if (longRunningOps.length > 0) {
      logger.economy.error('⚠️ Operações em execução há muito tempo', {
        operacoesLentas: longRunningOps.map(op => ({
          operation: op.operation,
          duration: `${(performance.now() - op.startTime).toFixed(2)}ms`
        }))
      });
    }

    logger.debug('📊 Stats de economia', {
      operacoesAtivas: activeOperations.length,
      operacoesLentas: longRunningOps.length
    });
  }
}

export const economyLogger = new EconomyLogger();

// Auto-log stats a cada 30 segundos em desenvolvimento
if (import.meta.env.DEV) {
  setInterval(() => {
    economyLogger.logPerformanceStats();
  }, 30000);
}
