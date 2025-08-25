import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { lazy, Suspense } from "react";
import Home from "@/pages/home";
import NotFound from "@/pages/not-found";

// Lazy load admin components to reduce initial bundle size
const AdminPage = lazy(() => import("@/pages/admin"));
const SuperAdminPage = lazy(() => import("@/pages/super-admin"));
const FraudAdminPage = lazy(() => import("@/pages/fraud-admin"));
const RedemptionAdminPage = lazy(() => import("@/pages/redemption-admin"));
const TaskVerificationAdminPage = lazy(() => import("@/pages/task-verification-admin"));
const AnalyticsDashboardPage = lazy(() => import("@/pages/analytics-dashboard"));
const PerformanceDashboardPage = lazy(() => import("@/pages/performance-dashboard"));
const RedeemPage = lazy(() => import("@/pages/redeem"));
const BrandPortal = lazy(() => import("@/pages/brand-portal"));

// Loading component for lazy-loaded pages
const PageLoading = () => (
  <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-800 to-indigo-900 flex items-center justify-center">
    <div className="text-center">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
      <p className="text-white">Loading...</p>
    </div>
  </div>
);

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/admin">
        <Suspense fallback={<PageLoading />}>
          <AdminPage />
        </Suspense>
      </Route>
      <Route path="/super-admin">
        <Suspense fallback={<PageLoading />}>
          <SuperAdminPage />
        </Suspense>
      </Route>
      <Route path="/fraud-admin">
        <Suspense fallback={<PageLoading />}>
          <FraudAdminPage />
        </Suspense>
      </Route>
      <Route path="/redemption-admin">
        <Suspense fallback={<PageLoading />}>
          <RedemptionAdminPage />
        </Suspense>
      </Route>
      <Route path="/task-verification-admin">
        <Suspense fallback={<PageLoading />}>
          <TaskVerificationAdminPage />
        </Suspense>
      </Route>
      <Route path="/analytics-dashboard">
        <Suspense fallback={<PageLoading />}>
          <AnalyticsDashboardPage />
        </Suspense>
      </Route>
      <Route path="/performance-dashboard">
        <Suspense fallback={<PageLoading />}>
          <PerformanceDashboardPage />
        </Suspense>
      </Route>
      <Route path="/redeem">
        <Suspense fallback={<PageLoading />}>
          <RedeemPage userId="demo-user" />
        </Suspense>
      </Route>
      <Route path="/brand-portal">
        <Suspense fallback={<PageLoading />}>
          <BrandPortal />
        </Suspense>
      </Route>

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
