import { useState, useEffect } from 'react';
import { logger } from '@/utils/logger';

interface NetworkStatus {
  isOnline: boolean;
  isReconnecting: boolean;
  connectionType: string | null;
}

export function useNetworkStatus() {
  const [networkStatus, setNetworkStatus] = useState<NetworkStatus>({
    isOnline: navigator.onLine,
    isReconnecting: false,
    connectionType: null
  });

  useEffect(() => {
    const updateNetworkStatus = () => {
      const isOnline = navigator.onLine;
      
      // Detectar tipo de conexão se disponível
      const connection = (navigator as any).connection || 
                        (navigator as any).mozConnection || 
                        (navigator as any).webkitConnection;
      
      const connectionType = connection ? connection.effectiveType : null;
      
      logger.debug(`🌐 Network status: ${isOnline ? 'online' : 'offline'}, type: ${connectionType}`);
      
      setNetworkStatus(prev => ({
        ...prev,
        isOnline,
        connectionType,
        isReconnecting: !prev.isOnline && isOnline // Se estava offline e agora online
      }));
      
      // Resetar estado de reconexão após um tempo
      if (!networkStatus.isOnline && isOnline) {
        setTimeout(() => {
          setNetworkStatus(prev => ({ ...prev, isReconnecting: false }));
        }, 2000);
      }
    };

    const handleOnline = () => {
      logger.debug('🌐 Conexão restaurada');
      updateNetworkStatus();
      // Disparar evento para outros hooks reagirem
      window.dispatchEvent(new CustomEvent('network-restored'));
    };

    const handleOffline = () => {
      logger.debug('🌐 Conexão perdida');
      updateNetworkStatus();
    };

    // Escutar mudanças de conexão
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    
    // Escutar mudanças no tipo de conexão (se suportado)
    if ((navigator as any).connection) {
      (navigator as any).connection.addEventListener('change', updateNetworkStatus);
    }

    // Verificar status inicial
    updateNetworkStatus();

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      if ((navigator as any).connection) {
        (navigator as any).connection.removeEventListener('change', updateNetworkStatus);
      }
    };
  }, [networkStatus.isOnline]);

  return networkStatus;
}