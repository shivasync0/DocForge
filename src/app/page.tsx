import { SiteShell } from "@/components/layout/site-shell";
import { ProjectIntakePanel } from "@/components/features/project-intake-panel";

export default function Home() {
  return (
    <SiteShell>
      <ProjectIntakePanel />
    </SiteShell>
  );
}
