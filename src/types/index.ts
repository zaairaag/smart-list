// Tipos principais do sistema de comparação de ofertas

// Enum para classificação de usuários
export type UserClassification = 
  | 'ADMIN'
  | 'TRIAL_ATIVO'
  | 'TRIAL_EXPIRADO'
  | 'PAGO_ATIVO'
  | 'PAGO_INATIVO';

export interface User {
  id: string;
  email: string;
  name: string;
  picture?: string;
  role: 'admin' | 'client';
  createdAt: Date;
}

// Interface para usuário com classificação unificada
export interface UserWithClassification {
  user_id: string;
  display_name?: string;
  email?: string;
  email_personalizado?: string;
  telefone?: string;
  cpf?: string;
  whatsapp?: string;
  avatar_url?: string;
  role?: string;
  account_status?: string;
  subscription_status?: string;
  trial_start_date?: string;
  trial_end_date?: string;
  trial_used?: boolean;
  created_at: string;
  user_classification: UserClassification;
  classification_display: string;
  user_email?: string;
}

export interface Supermercado {
  id: string;
  nome: string;
  logo_url?: string;
  endereco?: string;
  cidade?: string;
  telefone?: string;
  website?: string;
  horario_abertura?: string;
  horario_fechamento?: string;
  latitude?: number;
  longitude?: number;
  ativo: boolean;
  created_at: string;
  updated_at: string;
}

export interface Oferta {
  id: string;
  produto_id: string;
  supermercado_id: string;
  preco_original: number;
  preco_oferta: number;
  desconto_percentual: number;
  data_fim?: string;
  destaque?: boolean;
  produtos: {
    id: string;
    nome: string;
    categoria: string;
    unidade: string;
    marca?: string;
    codigo_barras?: string;
    imagem_url?: string;
    grupo_comparacao?: string;
    permite_comparacao?: boolean;
  };
  supermercados: {
    id: string;
    nome: string;
    logo_url?: string;
  };
}

export interface ItemCarrinho {
  ofertaId: string;
  oferta: Oferta;
  quantidade: number;
  total: number;
}

export interface ListaCompras {
  id: string;
  items: ItemCarrinho[];
  total: number;
  createdAt: Date;
}

export interface ComparacaoSupermercado {
  supermercado: Supermercado;
  items: ItemCarrinho[];
  total: number;
  economia?: number;
}

export interface FiltrosOfertas {
  pesquisa?: string;
  supermercados?: string[];
  categorias?: string[];
  precoMin?: number;
  precoMax?: number;
  validadeAte?: Date;
  destaque?: boolean;
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

// Estados de loading e erro
export interface ApiState<T> {
  data: T;
  loading: boolean;
  error: string | null;
}

// Categorias predefinidas
export const CATEGORIAS = [
  'Açoughe e Peixaria',
  'Bebidas',
  'Cereais e Grãos',
  'Congelados',
  'Doces e Sobremesas',
  'Frios e Laticínios',
  'Frutas e Verduras',
  'Higiene e Beleza',
  'Limpeza',
  'Mercearia',
  'Padaria',
  'Pet',
  'Outros'
] as const;

export type Categoria = typeof CATEGORIAS[number];

// Unidades de medida
export const UNIDADES = [
  'kg',
  'g',
  'litro',
  'ml',
  'unidade',
  'pacote',
  'caixa',
  'lata',
  'garrafa'
] as const;

export type Unidade = typeof UNIDADES[number];
