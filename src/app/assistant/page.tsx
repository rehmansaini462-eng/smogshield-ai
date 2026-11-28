import type { Metadata } from "next";
import { AppHeader } from "@/components/layout/AppHeader";
import { AssistantChat } from "@/components/assistant/AssistantChat";

export const metadata: Metadata = {
  title: "Assistant — SmogShield AI",
  description:
    "Ask SmogShield AI Assistant about air quality, smog precautions, outdoor exercise, and indoor air protection.",
};

export default function AssistantPage() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-950 text-slate-50">
      <AppHeader />
      <main className="flex flex-1 flex-col">
        <AssistantChat />
      </main>
    </div>
  );
}
