import { AppHeader } from "@/components/layout/AppHeader";
import { AirQualityDashboard } from "@/components/dashboard/AirQualityDashboard";

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-950 text-slate-50">
      <AppHeader />
      <main className="flex flex-1 flex-col">
        <AirQualityDashboard />
      </main>
    </div>
  );
}
