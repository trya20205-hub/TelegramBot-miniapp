import compression from 'compression';
import { Express, Request, Response, NextFunction } from 'express';
import { cacheService } from './cache';

// Performance monitoring
export class PerformanceMonitor {
  private metrics = new Map<string, {
    totalTime: number;
    count: number;
    errors: number;
    lastExecuted: number;
  }>();

  // Track function execution time
  async trackExecution<T>(
    name: string, 
    fn: () => Promise<T>
  ): Promise<T> {
    const start = Date.now();
    const metric = this.metrics.get(name) || {
      totalTime: 0,
      count: 0,
      errors: 0,
      lastExecuted: 0
    };

    try {
      const result = await fn();
      const duration = Date.now() - start;
      
      metric.totalTime += duration;
      metric.count++;
      metric.lastExecuted = Date.now();
      
      this.metrics.set(name, metric);
      
      // Log slow operations
      if (duration > 1000) {
        console.warn(`Slow operation detected: ${name} took ${duration}ms`);
      }
      
      return result;
    } catch (error) {
      metric.errors++;
      metric.lastExecuted = Date.now();
      this.metrics.set(name, metric);
      throw error;
    }
  }

  // Get performance metrics
  getMetrics(): Record<string, any> {
    const result: Record<string, any> = {};
    
    for (const [name, metric] of this.metrics.entries()) {
      result[name] = {
        averageTime: metric.count > 0 ? metric.totalTime / metric.count : 0,
        totalExecutions: metric.count,
        errorRate: metric.count > 0 ? (metric.errors / metric.count) * 100 : 0,
        lastExecuted: new Date(metric.lastExecuted).toISOString()
      };
    }
    
    return result;
  }

  // Reset metrics
  reset(): void {
    this.metrics.clear();
  }
}

// Response caching middleware
export function cacheMiddleware(duration: number = 300) {
  return async (req: Request, res: Response, next: NextFunction) => {
    // Only cache GET requests
    if (req.method !== 'GET') {
      return next();
    }

    // Skip caching for admin routes and user-specific data
    const skipPaths = ['/api/auth', '/api/admin', '/api/user'];
    if (skipPaths.some(path => req.path.startsWith(path))) {
      return next();
    }

    const cacheKey = `response:${req.path}:${JSON.stringify(req.query)}`;
    
    try {
      const cached = await cacheService.get(cacheKey);
      if (cached) {
        const data = JSON.parse(cached);
        res.set('X-Cache', 'HIT');
        res.set('Content-Type', 'application/json');
        return res.json(data);
      }
    } catch (error) {
      console.error('Cache middleware error:', error);
    }

    // Intercept response
    const originalSend = res.json;
    res.json = function(data: any) {
      // Cache successful responses
      if (res.statusCode === 200) {
        cacheService.set(cacheKey, JSON.stringify(data), duration).catch(console.error);
      }
      res.set('X-Cache', 'MISS');
      return originalSend.call(this, data);
    };

    next();
  };
}

// Rate limiting middleware
export function rateLimitMiddleware(
  maxRequests: number = 100, 
  windowSeconds: number = 3600
) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const clientId = req.ip || 'unknown';
    const key = `rate_limit:${clientId}`;
    
    try {
      const result = await cacheService.rateLimit(key, maxRequests, windowSeconds);
      
      res.set({
        'X-RateLimit-Limit': maxRequests.toString(),
        'X-RateLimit-Remaining': result.remaining.toString(),
        'X-RateLimit-Reset': Math.ceil(result.resetTime / 1000).toString()
      });

      if (!result.allowed) {
        return res.status(429).json({
          error: 'Too many requests',
          retryAfter: Math.ceil((result.resetTime - Date.now()) / 1000)
        });
      }
    } catch (error) {
      console.error('Rate limit error:', error);
    }

    next();
  };
}

// Database query optimization
export class QueryOptimizer {
  private queryCache = new Map<string, any>();
  private queryStats = new Map<string, {
    count: number;
    totalTime: number;
    errors: number;
  }>();

  // Cache database queries
  async cachedQuery<T>(
    key: string,
    queryFn: () => Promise<T>,
    cacheTime: number = 300
  ): Promise<T> {
    return cacheService.cached(
      `query:${key}`,
      queryFn,
      cacheTime
    );
  }

  // Track query performance
  async trackQuery<T>(
    queryName: string,
    queryFn: () => Promise<T>
  ): Promise<T> {
    const start = Date.now();
    const stats = this.queryStats.get(queryName) || {
      count: 0,
      totalTime: 0,
      errors: 0
    };

    try {
      const result = await queryFn();
      const duration = Date.now() - start;
      
      stats.count++;
      stats.totalTime += duration;
      this.queryStats.set(queryName, stats);

      // Log slow queries
      if (duration > 500) {
        console.warn(`Slow query: ${queryName} took ${duration}ms`);
      }

      return result;
    } catch (error) {
      stats.errors++;
      this.queryStats.set(queryName, stats);
      throw error;
    }
  }

  getQueryStats(): Record<string, any> {
    const result: Record<string, any> = {};
    
    for (const [name, stats] of this.queryStats.entries()) {
      result[name] = {
        averageTime: stats.count > 0 ? stats.totalTime / stats.count : 0,
        totalQueries: stats.count,
        errorRate: stats.count > 0 ? (stats.errors / stats.count) * 100 : 0
      };
    }
    
    return result;
  }
}

// Memory usage monitoring
export class MemoryMonitor {
  private interval: NodeJS.Timeout | null = null;
  private metrics: Array<{
    timestamp: number;
    heapUsed: number;
    heapTotal: number;
    external: number;
    rss: number;
  }> = [];

  start(intervalMs: number = 30000): void {
    this.interval = setInterval(() => {
      const usage = process.memoryUsage();
      this.metrics.push({
        timestamp: Date.now(),
        heapUsed: usage.heapUsed,
        heapTotal: usage.heapTotal,
        external: usage.external,
        rss: usage.rss
      });

      // Keep only last 24 hours of data
      const cutoff = Date.now() - (24 * 60 * 60 * 1000);
      this.metrics = this.metrics.filter(m => m.timestamp > cutoff);

      // Warn if memory usage is high
      const heapUsedMB = usage.heapUsed / 1024 / 1024;
      if (heapUsedMB > 500) {
        console.warn(`High memory usage: ${heapUsedMB.toFixed(2)}MB`);
      }
    }, intervalMs);
  }

  stop(): void {
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
  }

  getMetrics() {
    return {
      current: process.memoryUsage(),
      history: this.metrics.slice(-100) // Last 100 readings
    };
  }

  forceGC(): void {
    if (global.gc) {
      global.gc();
      console.log('Garbage collection forced');
    } else {
      console.warn('Garbage collection not exposed. Start with --expose-gc flag');
    }
  }
}

// Application performance setup
export function setupPerformanceOptimizations(app: Express): {
  monitor: PerformanceMonitor;
  queryOptimizer: QueryOptimizer;
  memoryMonitor: MemoryMonitor;
} {
  const monitor = new PerformanceMonitor();
  const queryOptimizer = new QueryOptimizer();
  const memoryMonitor = new MemoryMonitor();

  // Enable compression
  app.use(compression({
    level: 6,
    threshold: 1024,
    filter: (req, res) => {
      if (req.headers['x-no-compression']) {
        return false;
      }
      return compression.filter(req, res);
    }
  }));

  // Apply caching middleware
  app.use('/api', cacheMiddleware(300)); // 5 minutes cache

  // Apply rate limiting
  app.use('/api', rateLimitMiddleware(1000, 3600)); // 1000 requests per hour

  // Request timing middleware
  app.use((req: Request, res: Response, next: NextFunction) => {
    const start = Date.now();
    
    res.on('finish', () => {
      const duration = Date.now() - start;
      
      // Log slow requests
      if (duration > 1000) {
        console.warn(`Slow request: ${req.method} ${req.path} took ${duration}ms`);
      }
      
      // Track in performance monitor
      monitor.trackExecution(`${req.method} ${req.path}`, async () => {
        return duration;
      }).catch(console.error);
    });
    
    next();
  });

  // Health check endpoint
  app.get('/api/health', (req: Request, res: Response) => {
    const memory = process.memoryUsage();
    const uptime = process.uptime();
    
    res.json({
      status: 'healthy',
      uptime: uptime,
      memory: {
        heapUsed: `${Math.round(memory.heapUsed / 1024 / 1024)}MB`,
        heapTotal: `${Math.round(memory.heapTotal / 1024 / 1024)}MB`,
        external: `${Math.round(memory.external / 1024 / 1024)}MB`,
        rss: `${Math.round(memory.rss / 1024 / 1024)}MB`
      },
      performance: monitor.getMetrics(),
      queries: queryOptimizer.getQueryStats(),
      timestamp: new Date().toISOString()
    });
  });

  // Performance metrics endpoint
  app.get('/api/performance', (req: Request, res: Response) => {
    res.json({
      application: monitor.getMetrics(),
      database: queryOptimizer.getQueryStats(),
      memory: memoryMonitor.getMetrics(),
      timestamp: new Date().toISOString()
    });
  });

  // Start memory monitoring
  memoryMonitor.start();

  // Graceful shutdown
  process.on('SIGTERM', () => {
    memoryMonitor.stop();
  });

  return { monitor, queryOptimizer, memoryMonitor };
}

// Exported above in class definitions