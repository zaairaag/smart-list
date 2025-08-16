// Common types for services
export interface BaseEntity {
  id: string;
  created_at: string;
  updated_at: string;
}

export interface PaginationParams {
  page?: number;
  limit?: number;
}

export interface FilterParams {
  search?: string;
  active?: boolean;
}

export interface SortParams {
  orderBy?: string;
  ascending?: boolean;
}

export interface ListParams extends PaginationParams, FilterParams, SortParams {}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface CreateParams<T> {
  data: Omit<T, keyof BaseEntity>;
}

export interface UpdateParams<T> {
  id: string;
  data: Partial<Omit<T, keyof BaseEntity>>;
}

export interface DeleteParams {
  id: string;
}

// Generic CRUD interface
export interface CrudService<T extends BaseEntity> {
  list(params?: ListParams): Promise<T[]>;
  getById(id: string): Promise<T | null>;
  create(params: CreateParams<T>): Promise<T>;
  update(params: UpdateParams<T>): Promise<T>;
  delete(params: DeleteParams): Promise<void>;
}