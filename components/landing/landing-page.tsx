import type { DirectoryOverview } from "@/modules/products/types";
import type { LaunchSummary } from "@/modules/launches/service";
import { SiteFooter } from "@/components/layout/site-footer";
import { LandingHeader } from "./landing-header";
import { LandingHero } from "./landing-hero";
import { LandingSections } from "./landing-sections";

interface LandingPageProps {
  overview: DirectoryOverview;
  launches: LaunchSummary[];
}

export function LandingPage({ overview, launches }: LandingPageProps) {
  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <LandingHeader />
      <main id="main-content" className="flex-1">
        <LandingHero overview={overview} launches={launches} />
        <LandingSections overview={overview} />
      </main>
      <SiteFooter />
    </div>
  );
}
