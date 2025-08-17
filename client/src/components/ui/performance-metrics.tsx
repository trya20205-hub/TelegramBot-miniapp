import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Activity, Server, Database, Zap } from 'lucide-react';

interface ServerMetrics {
  status: string;
  uptime: number;
  memory: {
    heapUsed: string;
    heapTotal: string;
    external: string;
    rss: string;
  };
  cache: {
    status: string;
    type: string;
  };
  timestamp: string;
}

export function PerformanceMetrics() {
  const [metrics, setMetrics] = useState<ServerMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchMetrics = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/performance/metrics');
      if (!response.ok) throw new Error('Failed to fetch metrics');
      
      const data = await response.json();
      setMetrics(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  const clearCache = async () => {
    try {
      const response = await fetch('/api/performance/cache/clear', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({})
      });
      
      if (response.ok) {
        await fetchMetrics(); // Refresh metrics
      }
    } catch (err) {
      setError('Failed to clear cache');
    }
  };

  useEffect(() => {
    fetchMetrics();
    
    // Auto-refresh every 30 seconds
    const interval = setInterval(fetchMetrics, 30000);
    return () => clearInterval(interval);
  }, []);

  const formatUptime = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${hours}h ${minutes}m`;
  };

  if (loading && !metrics) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <Card key={i}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <div className="h-4 w-20 bg-gray-200 rounded animate-pulse" />
              <div className="h-4 w-4 bg-gray-200 rounded animate-pulse" />
            </CardHeader>
            <CardContent>
              <div className="h-6 bg-gray-200 rounded animate-pulse mb-2" />
              <div className="h-3 bg-gray-200 rounded animate-pulse" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="text-center text-red-600">
            <p>Error loading performance metrics: {error}</p>
            <Button onClick={fetchMetrics} className="mt-2" variant="outline">
              Retry
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!metrics) return null;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Server Status</CardTitle>
            <Server className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="flex items-center space-x-2">
              <Badge variant={metrics.status === 'healthy' ? 'default' : 'destructive'}>
                {metrics.status}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Uptime: {formatUptime(metrics.uptime)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Memory Usage</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.memory.heapUsed}</div>
            <p className="text-xs text-muted-foreground">
              of {metrics.memory.heapTotal} heap
            </p>
            <div className="mt-2 space-y-1">
              <div className="flex justify-between text-xs">
                <span>RSS: {metrics.memory.rss}</span>
                <span>External: {metrics.memory.external}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Cache System</CardTitle>
            <Database className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="flex items-center space-x-2">
              <Badge variant={metrics.cache.status === 'active' ? 'default' : 'secondary'}>
                {metrics.cache.status}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Type: {metrics.cache.type}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Last Updated</CardTitle>
            <Zap className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-sm">
              {new Date(metrics.timestamp).toLocaleTimeString()}
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Auto-refresh: 30s
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="flex justify-between items-center">
        <div className="space-x-2">
          <Button onClick={fetchMetrics} variant="outline" size="sm">
            Refresh Now
          </Button>
          <Button onClick={clearCache} variant="outline" size="sm">
            Clear Cache
          </Button>
        </div>
        
        <div className="text-xs text-muted-foreground">
          Performance monitoring active
        </div>
      </div>
    </div>
  );
}