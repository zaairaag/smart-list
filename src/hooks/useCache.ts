import { useState, useCallback } from 'react';

interface CacheItem<T> {
  data: T;
  timestamp: number;
  expiresIn: number;
}

interface CacheOptions {
  ttl?: number; // Time to live in milliseconds
}

export function useCache<T>(defaultTtl: number = 5 * 60 * 1000) { // 5 minutes default
  const [cache, setCache] = useState<Map<string, CacheItem<T>>>(new Map());

  const get = useCallback((key: string): T | null => {
    const item = cache.get(key);
    if (!item) return null;

    const now = Date.now();
    if (now > item.timestamp + item.expiresIn) {
      cache.delete(key);
      setCache(new Map(cache));
      return null;
    }

    return item.data;
  }, [cache]);

  const set = useCallback((key: string, data: T, options?: CacheOptions) => {
    const ttl = options?.ttl || defaultTtl;
    const item: CacheItem<T> = {
      data,
      timestamp: Date.now(),
      expiresIn: ttl
    };

    const newCache = new Map(cache);
    newCache.set(key, item);
    setCache(newCache);
  }, [cache, defaultTtl]);

  const invalidate = useCallback((key: string) => {
    const newCache = new Map(cache);
    newCache.delete(key);
    setCache(newCache);
  }, [cache]);

  const clear = useCallback(() => {
    setCache(new Map());
  }, []);

  return { get, set, invalidate, clear };
}