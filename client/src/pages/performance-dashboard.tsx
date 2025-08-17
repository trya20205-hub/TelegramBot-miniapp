import React from 'react';
import { PerformanceDashboard } from '@/components/ui/performance-dashboard';
import { PerformanceMetrics } from '@/components/ui/performance-metrics';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

export default function PerformanceDashboardPage() {
  return (
    <div className="container mx-auto py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Performance Dashboard</h1>
        <p className="text-muted-foreground mt-2">
          Monitor system performance, client metrics, and optimize user experience
        </p>
      </div>
      
      <Tabs defaultValue="server" className="space-y-6">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="server">Server Performance</TabsTrigger>
          <TabsTrigger value="client">Client Performance</TabsTrigger>
        </TabsList>
        
        <TabsContent value="server" className="space-y-6">
          <div>
            <h2 className="text-xl font-semibold mb-4">Server Metrics</h2>
            <PerformanceMetrics />
          </div>
        </TabsContent>
        
        <TabsContent value="client" className="space-y-6">
          <div>
            <h2 className="text-xl font-semibold mb-4">Client Performance</h2>
            <PerformanceDashboard />
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}