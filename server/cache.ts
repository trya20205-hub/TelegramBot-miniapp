// Redis is optional, will fallback to memory cache if not available
let createClient: any;
try {
  const redis = require('redis');
  createClient = redis.createClient;
} catch (error) {
  console.log('Redis not available, using memory cache only');
}

interface CacheClient {
  get(key: string): Promise<string | null>;
  set(key: string, value: string, expireInSeconds?: number): Promise<void>;
  del(key: string): Promise<void>;
  exists(key: string): Promise<boolean>;
  incr(key: string): Promise<number>;
  expire(key: string, seconds: number): Promise<void>;
}

class MemoryCache implements CacheClient {
  private cache = new Map<string, { value: string; expires?: number }>();

  async get(key: string): Promise<string | null> {
    const item = this.cache.get(key);
    if (!item) return null;
    
    if (item.expires && item.expires < Date.now()) {
      this.cache.delete(key);
      return null;
    }
    
    return item.value;
  }

  async set(key: string, value: string, expireInSeconds?: number): Promise<void> {
    const expires = expireInSeconds ? Date.now() + (expireInSeconds * 1000) : undefined;
    this.cache.set(key, { value, expires });
  }

  async del(key: string): Promise<void> {
    this.cache.delete(key);
  }

  async exists(key: string): Promise<boolean> {
    const exists = this.cache.has(key);
    if (!exists) return false;
    
    const item = this.cache.get(key)!;
    if (item.expires && item.expires < Date.now()) {
      this.cache.delete(key);
      return false;
    }
    
    return true;
  }

  async incr(key: string): Promise<number> {
    const current = await this.get(key);
    const newValue = (parseInt(current || '0') + 1);
    await this.set(key, newValue.toString());
    return newValue;
  }

  async expire(key: string, seconds: number): Promise<void> {
    const item = this.cache.get(key);
    if (item) {
      item.expires = Date.now() + (seconds * 1000);
    }
  }

  // Cleanup expired items periodically
  startCleanup() {
    setInterval(() => {
      const now = Date.now();
      for (const [key, item] of this.cache.entries()) {
        if (item.expires && item.expires < now) {
          this.cache.delete(key);
        }
      }
    }, 60000); // Clean every minute
  }
}

class RedisCache implements CacheClient {
  private client: any;
  private connected = false;

  constructor() {
    if (process.env.REDIS_URL && createClient) {
      this.client = createClient({ url: process.env.REDIS_URL });
      this.client.on('error', (err: any) => console.log('Redis Client Error', err));
      this.connect();
    }
  }

  private async connect() {
    try {
      if (this.client && !this.connected) {
        await this.client.connect();
        this.connected = true;
        console.log('Redis connected successfully');
      }
    } catch (error) {
      console.log('Redis connection failed, falling back to memory cache');
    }
  }

  async get(key: string): Promise<string | null> {
    if (!this.connected) return null;
    try {
      return await this.client.get(key);
    } catch (error) {
      console.error('Redis get error:', error);
      return null;
    }
  }

  async set(key: string, value: string, expireInSeconds?: number): Promise<void> {
    if (!this.connected) return;
    try {
      if (expireInSeconds) {
        await this.client.setEx(key, expireInSeconds, value);
      } else {
        await this.client.set(key, value);
      }
    } catch (error) {
      console.error('Redis set error:', error);
    }
  }

  async del(key: string): Promise<void> {
    if (!this.connected) return;
    try {
      await this.client.del(key);
    } catch (error) {
      console.error('Redis del error:', error);
    }
  }

  async exists(key: string): Promise<boolean> {
    if (!this.connected) return false;
    try {
      const result = await this.client.exists(key);
      return result === 1;
    } catch (error) {
      console.error('Redis exists error:', error);
      return false;
    }
  }

  async incr(key: string): Promise<number> {
    if (!this.connected) return 0;
    try {
      return await this.client.incr(key);
    } catch (error) {
      console.error('Redis incr error:', error);
      return 0;
    }
  }

  async expire(key: string, seconds: number): Promise<void> {
    if (!this.connected) return;
    try {
      await this.client.expire(key, seconds);
    } catch (error) {
      console.error('Redis expire error:', error);
    }
  }
}

// Cache service with fallback
export class CacheService {
  private primaryCache: CacheClient;
  private fallbackCache: CacheClient;

  constructor() {
    this.primaryCache = new RedisCache();
    this.fallbackCache = new MemoryCache();
    (this.fallbackCache as MemoryCache).startCleanup();
  }

  async get(key: string): Promise<string | null> {
    let result = await this.primaryCache.get(key);
    if (result === null) {
      result = await this.fallbackCache.get(key);
    }
    return result;
  }

  async set(key: string, value: string, expireInSeconds?: number): Promise<void> {
    await Promise.all([
      this.primaryCache.set(key, value, expireInSeconds),
      this.fallbackCache.set(key, value, expireInSeconds)
    ]);
  }

  async del(key: string): Promise<void> {
    await Promise.all([
      this.primaryCache.del(key),
      this.fallbackCache.del(key)
    ]);
  }

  async exists(key: string): Promise<boolean> {
    const exists = await this.primaryCache.exists(key);
    if (!exists) {
      return await this.fallbackCache.exists(key);
    }
    return exists;
  }

  async incr(key: string): Promise<number> {
    const result = await this.primaryCache.incr(key);
    if (result === 0) {
      return await this.fallbackCache.incr(key);
    }
    return result;
  }

  async expire(key: string, seconds: number): Promise<void> {
    await Promise.all([
      this.primaryCache.expire(key, seconds),
      this.fallbackCache.expire(key, seconds)
    ]);
  }

  // Cached wrapper for functions
  async cached<T>(
    key: string, 
    fn: () => Promise<T>, 
    expireInSeconds = 300
  ): Promise<T> {
    const cached = await this.get(key);
    if (cached) {
      try {
        return JSON.parse(cached);
      } catch (error) {
        console.error('Cache parse error:', error);
      }
    }

    const result = await fn();
    await this.set(key, JSON.stringify(result), expireInSeconds);
    return result;
  }

  // Rate limiting
  async rateLimit(
    key: string, 
    maxRequests: number, 
    windowSeconds: number
  ): Promise<{ allowed: boolean; remaining: number; resetTime: number }> {
    const current = await this.incr(key);
    
    if (current === 1) {
      await this.expire(key, windowSeconds);
    }

    const remaining = Math.max(0, maxRequests - current);
    const resetTime = Date.now() + (windowSeconds * 1000);

    return {
      allowed: current <= maxRequests,
      remaining,
      resetTime
    };
  }
}

export const cacheService = new CacheService();