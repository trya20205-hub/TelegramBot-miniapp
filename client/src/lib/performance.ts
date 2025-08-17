// Client-side performance optimization utilities

interface PerformanceMetrics {
  navigation: PerformanceNavigationTiming | null;
  resources: PerformanceResourceTiming[];
  memory?: any;
  connection?: any;
}

export class ClientPerformanceMonitor {
  private metrics: PerformanceMetrics = {
    navigation: null,
    resources: [],
    memory: undefined,
    connection: undefined
  };

  constructor() {
    this.collectMetrics();
    this.setupPerformanceObserver();
  }

  private collectMetrics(): void {
    if (typeof window === 'undefined') return;

    // Navigation timing
    const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
    this.metrics.navigation = navigation;

    // Resource timing
    this.metrics.resources = performance.getEntriesByType('resource') as PerformanceResourceTiming[];

    // Memory info (Chrome only)
    if ('memory' in performance) {
      this.metrics.memory = (performance as any).memory;
    }

    // Connection info
    if ('connection' in navigator) {
      this.metrics.connection = (navigator as any).connection;
    }
  }

  private setupPerformanceObserver(): void {
    if (typeof window === 'undefined' || !('PerformanceObserver' in window)) return;

    // Observe new resource timings
    const resourceObserver = new PerformanceObserver((list) => {
      const entries = list.getEntries() as PerformanceResourceTiming[];
      this.metrics.resources.push(...entries);
      
      // Keep only recent entries (last 100)
      if (this.metrics.resources.length > 100) {
        this.metrics.resources = this.metrics.resources.slice(-100);
      }
    });

    try {
      resourceObserver.observe({ entryTypes: ['resource'] });
    } catch (e) {
      console.warn('Performance observer not supported for resources');
    }

    // Observe largest contentful paint
    const lcpObserver = new PerformanceObserver((list) => {
      const entries = list.getEntries();
      const lastEntry = entries[entries.length - 1];
      console.log('LCP:', lastEntry.startTime);
    });

    try {
      lcpObserver.observe({ entryTypes: ['largest-contentful-paint'] });
    } catch (e) {
      console.warn('Performance observer not supported for LCP');
    }
  }

  getMetrics(): PerformanceMetrics {
    this.collectMetrics();
    return { ...this.metrics };
  }

  getPageLoadTime(): number {
    if (!this.metrics.navigation) return 0;
    return this.metrics.navigation.loadEventEnd - this.metrics.navigation.navigationStart;
  }

  getDOMContentLoadedTime(): number {
    if (!this.metrics.navigation) return 0;
    return this.metrics.navigation.domContentLoadedEventEnd - this.metrics.navigation.navigationStart;
  }

  getSlowResources(threshold: number = 1000): PerformanceResourceTiming[] {
    return this.metrics.resources.filter(resource => resource.duration > threshold);
  }

  // Track custom user interactions
  trackInteraction(name: string, duration: number): void {
    if (typeof window === 'undefined') return;
    
    performance.mark(`${name}-start`);
    setTimeout(() => {
      performance.mark(`${name}-end`);
      performance.measure(name, `${name}-start`, `${name}-end`);
    }, duration);
  }

  // Get Web Vitals
  getWebVitals(): Promise<any> {
    return new Promise((resolve) => {
      import('web-vitals').then(({ getCLS, getFID, getFCP, getLCP, getTTFB }) => {
        const vitals: any = {};
        
        getCLS((metric) => vitals.cls = metric);
        getFID((metric) => vitals.fid = metric);
        getFCP((metric) => vitals.fcp = metric);
        getLCP((metric) => vitals.lcp = metric);
        getTTFB((metric) => vitals.ttfb = metric);
        
        setTimeout(() => resolve(vitals), 100);
      }).catch(() => {
        console.warn('Web Vitals library not available');
        resolve({});
      });
    });
  }
}

// React Hook for performance monitoring
import React from 'react';

export function usePerformanceMonitor() {
  const monitor = new ClientPerformanceMonitor();
  
  return {
    getMetrics: () => monitor.getMetrics(),
    getPageLoadTime: () => monitor.getPageLoadTime(),
    getDOMContentLoadedTime: () => monitor.getDOMContentLoadedTime(),
    getSlowResources: (threshold?: number) => monitor.getSlowResources(threshold),
    trackInteraction: (name: string, duration: number) => monitor.trackInteraction(name, duration),
    getWebVitals: () => monitor.getWebVitals()
  };
}

// Lazy loading utility
export function createLazyComponent<T extends React.ComponentType<any>>(
  importFn: () => Promise<{ default: T }>
): React.LazyExoticComponent<T> {
  return React.lazy(importFn);
}

// Image optimization
export function optimizeImage(src: string, width?: number, height?: number, quality: number = 75): string {
  // For production, you might want to use a service like Cloudinary or ImageKit
  if (!width && !height) return src;
  
  const params = new URLSearchParams();
  if (width) params.set('w', width.toString());
  if (height) params.set('h', height.toString());
  params.set('q', quality.toString());
  
  return `${src}?${params.toString()}`;
}

// Debounce utility for search/input optimization
export function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout;
  
  return (...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func.apply(this, args), wait);
  };
}

// Throttle utility for scroll/resize events
export function throttle<T extends (...args: any[]) => any>(
  func: T,
  limit: number
): (...args: Parameters<T>) => void {
  let inThrottle: boolean;
  
  return (...args: Parameters<T>) => {
    if (!inThrottle) {
      func.apply(this, args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  };
}

// Service Worker registration for caching
export function registerServiceWorker(): void {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
  
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js')
      .then((registration) => {
        console.log('SW registered: ', registration);
      })
      .catch((registrationError) => {
        console.log('SW registration failed: ', registrationError);
      });
  });
}

// Bundle analyzer for development
export function analyzeBundleSize(): void {
  if (process.env.NODE_ENV !== 'development') return;
  
  console.log('Bundle analysis requires additional configuration. Use npm run build -- --analyze to analyze bundle size');
}