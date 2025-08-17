import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";

import Home from "@/pages/home";
import AdminPage from "@/pages/admin";
import FraudAdminPage from "@/pages/fraud-admin";
import RedemptionAdminPage from "@/pages/redemption-admin";
import TaskVerificationAdminPage from "@/pages/task-verification-admin";
import AnalyticsDashboardPage from "@/pages/analytics-dashboard";
import PerformanceDashboardPage from "@/pages/performance-dashboard";
import RedeemPage from "@/pages/redeem";
import BrandPortal from "@/pages/brand-portal";
import Leaderboard from "@/pages/leaderboard";
import Community from "@/pages/community";
import Achievements from "@/pages/achievements";
import Navigation from "@/components/Navigation";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <div className="flex h-screen bg-gray-50 dark:bg-gray-900">
      <Navigation />
      <div className="flex-1 overflow-auto">
        <Switch>
          <Route path="/" component={Home} />
          <Route path="/leaderboard" component={Leaderboard} />
          <Route path="/community" component={Community} />
          <Route path="/achievements" component={Achievements} />
          <Route path="/admin" component={AdminPage} />
          <Route path="/fraud-admin" component={FraudAdminPage} />
          <Route path="/redemption-admin" component={RedemptionAdminPage} />
          <Route path="/task-verification-admin" component={TaskVerificationAdminPage} />
          <Route path="/analytics-dashboard" component={AnalyticsDashboardPage} />
          <Route path="/performance-dashboard" component={PerformanceDashboardPage} />
          <Route path="/redeem">
            <RedeemPage userId="demo-user" />
          </Route>
          <Route path="/brand-portal" component={BrandPortal} />
          <Route component={NotFound} />
        </Switch>
      </div>
    </div>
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
