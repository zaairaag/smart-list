type LogLevel = 'debug' | 'info' | 'warn' | 'error';

interface LogEntry {
  level: LogLevel;
  message: string;
  data?: any;
  timestamp: Date;
  context?: string;
}

class Logger {
  private isDevelopment = import.meta.env.DEV;
  private enabledLevels: LogLevel[] = this.isDevelopment 
    ? ['debug', 'info', 'warn', 'error']
    : ['warn', 'error'];

  private formatMessage(entry: LogEntry): string {
    const timestamp = entry.timestamp.toISOString();
    const context = entry.context ? `[${entry.context}]` : '';
    return `${timestamp} ${context} ${entry.message}`;
  }

  private shouldLog(level: LogLevel): boolean {
    return this.enabledLevels.includes(level);
  }

  private log(level: LogLevel, message: string, data?: any, context?: string) {
    if (!this.shouldLog(level)) return;

    const entry: LogEntry = {
      level,
      message,
      data,
      timestamp: new Date(),
      context
    };

    const formattedMessage = this.formatMessage(entry);

    switch (level) {
      case 'debug':
        console.debug(formattedMessage, data || '');
        break;
      case 'info':
        console.info(formattedMessage, data || '');
        break;
      case 'warn':
        console.warn(formattedMessage, data || '');
        break;
      case 'error':
        console.error(formattedMessage, data || '');
        break;
    }
  }

  debug(message: string, data?: any, context?: string) {
    this.log('debug', message, data, context);
  }

  info(message: string, data?: any, context?: string) {
    this.log('info', message, data, context);
  }

  warn(message: string, data?: any, context?: string) {
    this.log('warn', message, data, context);
  }

  error(message: string, error?: any, context?: string) {
    this.log('error', message, error, context);
  }

  // Métodos específicos para contextos comuns
  database = {
    query: (message: string, data?: any) => this.debug(message, data, 'DATABASE'),
    error: (message: string, error?: any) => this.error(message, error, 'DATABASE')
  };

  api = {
    request: (message: string, data?: any) => this.debug(message, data, 'API'),
    response: (message: string, data?: any) => this.debug(message, data, 'API'),
    error: (message: string, error?: any) => this.error(message, error, 'API')
  };

  ui = {
    interaction: (message: string, data?: any) => this.debug(message, data, 'UI'),
    navigation: (message: string, data?: any) => this.info(message, data, 'UI'),
    error: (message: string, error?: any) => this.error(message, error, 'UI')
  };

  economy = {
    calculation: (message: string, data?: any) => this.debug(message, data, 'ECONOMY'),
    result: (message: string, data?: any) => this.info(message, data, 'ECONOMY'),
    error: (message: string, error?: any) => this.error(message, error, 'ECONOMY')
  };
}

export const logger = new Logger();