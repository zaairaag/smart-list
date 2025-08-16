import React, { useState, useEffect } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Wifi, WifiOff, RefreshCw } from 'lucide-react';
import { usePageVisibility } from '@/hooks/usePageVisibility';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import { toast } from 'sonner';

export function ReconnectionIndicator() {
  const [isReconnecting, setIsReconnecting] = useState(false);
  const { isVisible, forceRevalidate } = usePageVisibility();
  const { isOnline, connectionType } = useNetworkStatus();

  useEffect(() => {
    const handleNetworkRestored = () => {
      if (isVisible) {
        toast.success(`Conexão restaurada${connectionType ? ` (${connectionType})` : ''}`);
        forceRevalidate();
      }
    };

    const handleAppBecameVisible = () => {
      if (isOnline) {
        setIsReconnecting(true);
        
        // Simular reconexão
        setTimeout(() => {
          setIsReconnecting(false);
          toast.success('Dados atualizados');
        }, 1500);
      }
    };

    window.addEventListener('network-restored', handleNetworkRestored);
    window.addEventListener('app-became-visible', handleAppBecameVisible);

    return () => {
      window.removeEventListener('network-restored', handleNetworkRestored);
      window.removeEventListener('app-became-visible', handleAppBecameVisible);
    };
  }, [isVisible, isOnline, connectionType, forceRevalidate]);

  if (isReconnecting) {
    return (
      <Alert className="fixed top-4 left-4 right-4 z-50 bg-blue-50 border-blue-200 dark:bg-blue-950 dark:border-blue-800">
        <RefreshCw className="h-4 w-4 animate-spin text-blue-600" />
        <AlertDescription className="text-blue-800 dark:text-blue-200">
          Atualizando dados...
        </AlertDescription>
      </Alert>
    );
  }

  if (!isOnline) {
    return (
      <Alert className="fixed top-4 left-4 right-4 z-50 bg-red-50 border-red-200 dark:bg-red-950 dark:border-red-800">
        <WifiOff className="h-4 w-4 text-red-600" />
        <AlertDescription className="text-red-800 dark:text-red-200 flex items-center justify-between">
          <span>Sem conexão com a internet</span>
          <Button
            variant="outline"
            size="sm"
            onClick={forceRevalidate}
            className="h-6 px-2 text-xs border-red-300 text-red-700 hover:bg-red-100 dark:border-red-700 dark:text-red-300 dark:hover:bg-red-900"
          >
            <RefreshCw className="h-3 w-3 mr-1" />
            Tentar novamente
          </Button>
        </AlertDescription>
      </Alert>
    );
  }

  return null;
}