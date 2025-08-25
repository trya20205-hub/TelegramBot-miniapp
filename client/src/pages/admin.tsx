import { AdminPanel } from "@/components/AdminPanel";
import { AdminGuard } from "@/components/AdminGuard";

export default function AdminPage() {
  return (
    <AdminGuard pageName="Task Administration">
      <AdminPanel />
    </AdminGuard>
  );
}