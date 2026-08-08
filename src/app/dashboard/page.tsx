import { DashboardClient } from "@/components/features/dashboard-client";
import { SiteShell } from "@/components/layout/site-shell";

export default function DashboardPage() {
  return (
    <SiteShell>
      <DashboardClient />
    </SiteShell>
  );
}
