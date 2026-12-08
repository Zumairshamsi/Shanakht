import type { ReactNode } from "react";

export function SetupNotice({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="rounded-xl border border-amber-300/60 bg-amber-50 p-5 text-sm text-amber-900 dark:border-amber-500/40 dark:bg-amber-950/40 dark:text-amber-200">
      <h2 className="text-base font-semibold">{title}</h2>
      <div className="mt-2 space-y-2 [&_code]:rounded [&_code]:bg-amber-900/10 [&_code]:px-1 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-xs dark:[&_code]:bg-amber-200/10">
        {children}
      </div>
    </div>
  );
}
