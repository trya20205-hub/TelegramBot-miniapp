import { AdminPanel } from "@/components/AdminPanel";

export default function AdminPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
      <div className="container max-w-6xl mx-auto p-6">
        <AdminPanel />
      </div>
    </div>
  );
}