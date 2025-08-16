
import React, { Component, ErrorInfo, ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { logger } from '@/utils/logger';

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
  retryCount: number;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, retryCount: 0 };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    // Detectar erros específicos do DOM
    const isDOMError = error.message.includes('insertBefore') || 
                      error.message.includes('removeChild') ||
                      error.message.includes('Node') ||
                      error.stack?.includes('insertBefore');
    
    return { 
      hasError: true, 
      error,
      retryCount: 0
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    const isDOMError = error.message.includes('insertBefore') || 
                      error.message.includes('removeChild') ||
                      error.message.includes('Node');

    logger.ui.error('Erro capturado pelo Error Boundary', { 
      error: error.message,
      stack: error.stack,
      isDOMError,
      componentStack: errorInfo.componentStack,
      retryCount: this.state.retryCount
    });
    
    if (this.props.onError) {
      this.props.onError(error, errorInfo);
    }

    // Para erros DOM, tentar recovery automático após um tempo
    if (isDOMError && this.state.retryCount < 2) {
      setTimeout(() => {
        this.handleRetry();
      }, 1000);
    }
  }

  handleRetry = () => {
    logger.ui.interaction('Tentando recuperar do erro', { 
      retryCount: this.state.retryCount + 1 
    });
    
    this.setState(prevState => ({ 
      hasError: false, 
      error: undefined,
      retryCount: prevState.retryCount + 1
    }));
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      const isDOMError = this.state.error?.message.includes('insertBefore') ||
                        this.state.error?.message.includes('removeChild');

      return (
        <Card className="mx-auto max-w-md mt-8">
          <CardHeader className="text-center">
            <AlertTriangle className="h-12 w-12 text-destructive mx-auto mb-4" />
            <CardTitle className="text-destructive">
              {isDOMError ? 'Problema de Sincronização' : 'Ops! Algo deu errado'}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-center space-y-4">
            <p className="text-muted-foreground">
              {isDOMError 
                ? 'Detectamos um problema na sincronização da interface. Isso pode acontecer em alguns dispositivos.'
                : 'Ocorreu um erro inesperado. Tente recarregar a página ou entre em contato com o suporte.'
              }
            </p>
            <div className="flex gap-2 justify-center">
              <Button 
                onClick={this.handleRetry}
                variant="outline"
                size="sm"
              >
                <RefreshCw className="h-4 w-4 mr-2" />
                Tentar novamente
              </Button>
              <Button 
                onClick={() => window.location.reload()}
                size="sm"
              >
                Recarregar página
              </Button>
            </div>
            {this.state.error && this.state.retryCount > 1 && (
              <details className="text-xs text-left bg-muted p-2 rounded">
                <summary className="cursor-pointer font-medium">Detalhes técnicos</summary>
                <pre className="mt-2 whitespace-pre-wrap break-words">
                  Tentativas de recovery: {this.state.retryCount}
                  {'\n'}
                  Erro: {this.state.error.message}
                  {isDOMError && '\n(Este é um erro de manipulação DOM - geralmente resolve com retry)'}
                </pre>
              </details>
            )}
          </CardContent>
        </Card>
      );
    }

    return this.props.children;
  }
}

export function withErrorBoundary<T extends object>(
  Component: React.ComponentType<T>,
  errorBoundaryProps?: Omit<ErrorBoundaryProps, 'children'>
) {
  return function WrappedComponent(props: T) {
    return (
      <ErrorBoundary {...errorBoundaryProps}>
        <Component {...props} />
      </ErrorBoundary>
    );
  };
}
