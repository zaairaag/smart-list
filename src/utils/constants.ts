export const FILTER_OPTIONS = {
  STATUS: {
    ALL: 'todos',
    ACTIVE: 'ativo',
    INACTIVE: 'inativo'
  },
  SUBSCRIPTION: {
    ALL: 'todos',
    FREE: 'free',
    PREMIUM: 'premium'
  },
  CATEGORIES: {
    ALL: 'Todas'
  },
  SUPERMARKETS: {
    ALL: 'Todos'
  }
} as const;

export const DEFAULT_PAGINATION = {
  PAGE: 1,
  PAGE_SIZE: 20,
  LIMIT: 50
} as const;

export const SORT_OPTIONS = {
  ASCENDING: true,
  DESCENDING: false
} as const;

// Status de assinatura
export const SUBSCRIPTION_STATUS = {
  FREE: 'free',
  PREMIUM: 'premium',
  SUSPENDED: 'suspended',
  BANNED: 'banned'
} as const;

// Status de conta
export const ACCOUNT_STATUS = {
  ACTIVE: 'active',
  SUSPENDED: 'suspended',
  BANNED: 'banned'
} as const;

// Configurações de paginação
export const PAGINATION_CONFIG = {
  DEFAULT_PAGE_SIZE: 20,
  ITEMS_PER_PAGE_HOME: 5,
  MAX_ITEMS_PER_PAGE: 100
} as const;

// Cache configurations (em milissegundos)
export const CACHE_TIME = {
  VERY_SHORT: 1 * 60 * 1000,    // 1 minuto
  SHORT: 2 * 60 * 1000,         // 2 minutos  
  MEDIUM: 5 * 60 * 1000,        // 5 minutos
  LONG: 15 * 60 * 1000,         // 15 minutos
  VERY_LONG: 30 * 60 * 1000     // 30 minutos
} as const;

// Configurações de polling/refresh
export const REFRESH_INTERVALS = {
  REAL_TIME: 5 * 1000,          // 5 segundos
  FREQUENT: 30 * 1000,          // 30 segundos
  MODERATE: 60 * 1000,          // 1 minuto
  SLOW: 5 * 60 * 1000           // 5 minutos
} as const;

// Toast messages padronizadas
export const TOAST_MESSAGES = {
  SUCCESS: {
    CREATED: 'Item criado com sucesso',
    UPDATED: 'Item atualizado com sucesso',
    DELETED: 'Item removido com sucesso',
    SAVED: 'Dados salvos com sucesso'
  },
  ERROR: {
    GENERIC: 'Ocorreu um erro inesperado',
    NETWORK: 'Erro de conexão',
    UNAUTHORIZED: 'Você não tem permissão para esta ação',
    NOT_FOUND: 'Item não encontrado',
    VALIDATION: 'Dados inválidos fornecidos'
  },
  WARNING: {
    UNSAVED_CHANGES: 'Você tem alterações não salvas',
    EXPIRED: 'Esta oferta já expirou',
    LOADING: 'Carregando dados...'
  }
} as const;

// Ordenação padrão
export const DEFAULT_SORTING = {
  OFFERS: {
    COLUMN: 'created_at',
    DIRECTION: 'desc'
  },
  PRODUCTS: {
    COLUMN: 'nome',
    DIRECTION: 'asc'
  },
  USERS: {
    COLUMN: 'created_at',
    DIRECTION: 'desc'
  },
  CATEGORIES: {
    COLUMN: 'ordem',
    DIRECTION: 'asc'
  },
  UNITS: {
    COLUMN: 'ordem',
    DIRECTION: 'asc'
  }
} as const;

// Cores do gráfico padronizadas
export const CHART_COLORS = [
  'hsl(var(--primary))',
  'hsl(var(--secondary))',
  'hsl(var(--accent))',
  '#8884d8',
  '#82ca9d',
  '#ffc658',
  '#ff7c7c',
  '#8dd1e1'
] as const;

// Limites de busca
export const SEARCH_LIMITS = {
  AUTOCOMPLETE: 10,
  PRODUCTS: 50,
  OFFERS: 100,
  ADMIN_LIST: 20
} as const;

// Status de ofertas
export const OFFER_STATUS = {
  ACTIVE: true,
  INACTIVE: false
} as const;

// Configurações de animação
export const ANIMATION_DURATIONS = {
  FAST: 150,
  MEDIUM: 300,
  SLOW: 500,
  TOOLTIP: 200
} as const;

// Service Messages
export const SERVICE_MESSAGES = {
  ERRORS: {
    UNAUTHORIZED: 'Usuário não autenticado',
    NETWORK_ERROR: 'Erro de conexão',
    VALIDATION_ERROR: 'Dados inválidos',
    NOT_FOUND: 'Recurso não encontrado',
    SERVER_ERROR: 'Erro interno do servidor',
    UNKNOWN_ERROR: 'Erro desconhecido'
  },
  SUCCESS: {
    CREATED: 'Criado com sucesso',
    UPDATED: 'Atualizado com sucesso',
    DELETED: 'Removido com sucesso',
    SAVED: 'Salvo com sucesso'
  },
  LOADING: {
    FETCHING: 'Carregando...',
    SAVING: 'Salvando...',
    DELETING: 'Removendo...',
    PROCESSING: 'Processando...'
  }
} as const;

// Database Operation Messages
export const DB_OPERATIONS = {
  CREATE: 'criar',
  READ: 'buscar',
  UPDATE: 'atualizar',
  DELETE: 'deletar',
  LIST: 'listar'
} as const;

// Form Validation Messages
export const VALIDATION_MESSAGES = {
  REQUIRED: 'Campo obrigatório',
  EMAIL_INVALID: 'Email inválido',
  PASSWORD_MIN_LENGTH: 'Senha deve ter pelo menos 6 caracteres',
  PHONE_INVALID: 'Telefone inválido',
  CPF_INVALID: 'CPF inválido',
  NUMERIC_ONLY: 'Apenas números são permitidos',
  MIN_VALUE: 'Valor muito baixo',
  MAX_VALUE: 'Valor muito alto'
} as const;

// UI Labels and Texts
export const UI_LABELS = {
  BUTTONS: {
    SAVE: 'Salvar',
    CANCEL: 'Cancelar',
    DELETE: 'Excluir',
    EDIT: 'Editar',
    ADD: 'Adicionar',
    SEARCH: 'Buscar',
    FILTER: 'Filtrar',
    CLEAR: 'Limpar',
    CONFIRM: 'Confirmar',
    BACK: 'Voltar',
    NEXT: 'Próximo',
    PREVIOUS: 'Anterior',
    CLOSE: 'Fechar'
  },
  PLACEHOLDERS: {
    SEARCH: 'Digite para buscar...',
    EMAIL: 'Seu email',
    PASSWORD: 'Sua senha',
    NAME: 'Seu nome',
    PHONE: 'Seu telefone',
    ADDRESS: 'Seu endereço'
  },
  STATES: {
    LOADING: 'Carregando...',
    EMPTY: 'Nenhum item encontrado',
    ERROR: 'Ocorreu um erro',
    SUCCESS: 'Sucesso!',
    NO_DATA: 'Sem dados disponíveis'
  }
} as const;