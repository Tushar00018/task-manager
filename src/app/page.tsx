import { Suspense } from "react";
import Dashboard from "@/components/Dashboard";

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 text-slate-500 text-sm">
          Loading...
        </div>
      }
    >
      <Dashboard />
    </Suspense>
  );
}
