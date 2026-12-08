"use client";

import dynamic from "next/dynamic";

const App = dynamic(() => import("../../shanakht/App"), {
  ssr: false,
  loading: () => (
    <div className="min-h-screen flex items-center justify-center bg-paper text-fg-3 text-sm">
      Loading Shanakht…
    </div>
  ),
});

export function ClientOnly() {
  return <App />;
}
