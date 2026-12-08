import Link from "next/link";
import { SiteHeaderAuth } from "./site-header-auth";

export function SiteHeader() {
  return (
    <header className="border-b border-black/10 dark:border-white/10">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-6 py-4">
        <Link href="/" className="text-base font-semibold tracking-tight">
          Human or AI?
        </Link>
        <nav className="flex items-center gap-3 text-sm">
          <Link
            href="/vault"
            className="rounded px-2 py-1 hover:bg-black/5 dark:hover:bg-white/10"
          >
            Vault
          </Link>
          <Link
            href="/test"
            className="rounded px-2 py-1 hover:bg-black/5 dark:hover:bg-white/10"
          >
            QA
          </Link>
          <SiteHeaderAuth />
        </nav>
      </div>
    </header>
  );
}
