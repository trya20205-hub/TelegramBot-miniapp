import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { usePerformanceMonitor } from '@/lib/performance';
import { Activity, Zap, Clock, TrendingUp } from 'lucide-react';

interface PerformanceStats {
  pageLoadTime: number;
  domContentLoaded: number;
  slowResources: any[];
  webVitals: any;
  memory?: any;
}

export function PerformanceDashboard() {
  const { getMetrics, getPageLoadTime, getDOMContentLoadedTime, getSlowResources, getWebVitals } = usePerformanceMonitor();
  const [stats, setStats] = useState<PerformanceStats>({
    pageLoadTime: 0,
    domContentLoaded: 0,
    slowResources: [],
    webVitals: {}
  });

  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadStats = async () => {
      try {
        const metrics = getMetrics();
        const vitals = await getWebVitals();
        
        setStats({
          pageLoadTime: getPageLoadTime(),
          domContentLoaded: getDOMContentLoadedTime(),
          slowResources: getSlowResources(1000),
          webVitals: vitals,
          memory: metrics.memory
        });
      } catch (error) {
        console.error('Error loading performance stats:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadStats();

    // Refresh stats every 30 seconds
    const interval = setInterval(loadStats, 30000);
    return () => clearInterval(interval);
  }, []);

  const formatTime = (time: number): string => {
    if (time < 1000) return `${Math.round(time)}ms`;
    return `${(time / 1000).toFixed(2)}s`;
  };

  const getScoreColor = (score: number, isLowerBetter: boolean = false): string => {
    if (isLowerBetter) {
      if (score < 1000) return 'text-green-600';
      if (score < 3000) return 'text-yellow-600';
      return 'text-red-600';
    } else {
      if (score > 80) return 'text-green-600';
      if (score > 50) return 'text-yellow-600';
      return 'text-red-600';
    }
  };

  if (isLoading) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <Card key={i}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Loading...</CardTitle>
              <div className="h-4 w-4 bg-gray-200 rounded animate-pulse" />
            </CardHeader>
            <CardContent>
              <div className="h-6 bg-gray-200 rounded animate-pulse" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Page Load Time</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${getScoreColor(stats.pageLoadTime, true)}`}>
              {formatTime(stats.pageLoadTime)}
            </div>
            <p className="text-xs text-muted-foreground">
              Time to load complete page
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">DOM Ready</CardTitle>
            <Zap className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${getScoreColor(stats.domContentLoaded, true)}`}>
              {formatTime(stats.domContentLoaded)}
            </div>
            <p className="text-xs text-muted-foreground">
              Time to DOM content loaded
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Slow Resources</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${stats.slowResources.length > 5 ? 'text-red-600' : stats.slowResources.length > 2 ? 'text-yellow-600' : 'text-green-600'}`}>
              {stats.slowResources.length}
            </div>
            <p className="text-xs text-muted-foreground">
              Resources taking &gt;1s to load
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Memory Usage</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats.memory ? `${Math.round(stats.memory.usedJSHeapSize / 1024 / 1024)}MB` : 'N/A'}
            </div>
            <p className="text-xs text-muted-foreground">
              JavaScript heap size
            </p>
            {stats.memory && (
              <Progress 
                value={(stats.memory.usedJSHeapSize / stats.memory.totalJSHeapSize) * 100} 
                className="mt-2"
              />
            )}
          </CardContent>
        </Card>
      </div>

      {/* Web Vitals */}
      {stats.webVitals && Object.keys(stats.webVitals).length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Core Web Vitals</CardTitle>
            <CardDescription>
              Performance metrics that Google considers important for user experience
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-3">
              {stats.webVitals.lcp && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">LCP</span>
                    <Badge variant={stats.webVitals.lcp.value < 2500 ? 'default' : stats.webVitals.lcp.value < 4000 ? 'secondary' : 'destructive'}>
                      {formatTime(stats.webVitals.lcp.value)}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">Largest Contentful Paint</p>
                </div>
              )}
              
              {stats.webVitals.fid && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">FID</span>
                    <Badge variant={stats.webVitals.fid.value < 100 ? 'default' : stats.webVitals.fid.value < 300 ? 'secondary' : 'destructive'}>
                      {formatTime(stats.webVitals.fid.value)}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">First Input Delay</p>
                </div>
              )}
              
              {stats.webVitals.cls && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">CLS</span>
                    <Badge variant={stats.webVitals.cls.value < 0.1 ? 'default' : stats.webVitals.cls.value < 0.25 ? 'secondary' : 'destructive'}>
                      {stats.webVitals.cls.value.toFixed(3)}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">Cumulative Layout Shift</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Slow Resources */}
      {stats.slowResources.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Slow Resources ({stats.slowResources.length})</CardTitle>
            <CardDescription>
              Resources that took longer than 1 second to load
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {stats.slowResources.slice(0, 10).map((resource, index) => (
                <div key={index} className="flex items-center justify-between text-sm">
                  <span className="truncate max-w-md" title={resource.name}>
                    {resource.name.split('/').pop() || resource.name}
                  </span>
                  <Badge variant="outline">
                    {formatTime(resource.duration)}
                  </Badge>
                </div>
              ))}
              {stats.slowResources.length > 10 && (
                <p className="text-xs text-muted-foreground">
                  And {stats.slowResources.length - 10} more...
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="flex justify-end">
        <Button 
          onClick={() => window.location.reload()} 
          variant="outline"
          size="sm"
        >
          Refresh Metrics
        </Button>
      </div>
    </div>
  );
}