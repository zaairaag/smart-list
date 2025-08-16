// Temporary type assertion helper for Supabase data
export const asArray = <T>(data: any): T[] => {
  if (!data) return [];
  if (Array.isArray(data)) return data as T[];
  return [data] as T[];
};

export const asObject = <T>(data: any): T | null => {
  if (!data) return null;
  return data as T;
};

export const assertDatabaseResult = <T>(data: any): T | null => {
  // Handle Supabase query errors
  if (data && typeof data === 'object' && 'error' in data) {
    console.warn('Database query returned error type, returning null');
    return null;
  }
  return data as T;
};

export const safeCastArray = <T>(data: any): T[] => {
  return Array.isArray(data) ? data as T[] : [];
};