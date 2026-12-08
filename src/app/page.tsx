import Link from "next/link";

const steps = [
  {
    title: "1 · Enroll yourself",
    body: "Upload a few clear photos and a short voice clip. They stay private in your account's sample vault.",
  },
  {
    title: "2 · Run an analysis",
    body: "Send an image, video frame, or audio clip. The detector compares it against your references and forensic signals.",
  },
  {
    title: "3 · Read the evidence",
    body: "Get a verdict, confidence score, and an explainable breakdown — not just a black-box label.",
  },
];

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-16">
      <section className="max-w-2xl">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-neutral-500">
          Deepfake &amp; synthetic media defense
        </p>
        <h1 className="mt-4 text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
          Human or AI?
        </h1>
        <p className="mt-4 text-lg leading-relaxed text-neutral-600 dark:text-neutral-400">
          Enroll trusted reference media for an identity, then check whether a new
          photo or voice clip is really them — with explainable evidence behind
          every verdict.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/vault"
            className="rounded-full bg-foreground px-6 py-3 text-sm font-medium text-background transition-opacity hover:opacity-90"
          >
            Open my vault
          </Link>
          <Link
            href="/test"
            className="rounded-full border border-black/15 px-6 py-3 text-sm font-medium transition-colors hover:bg-black/5 dark:border-white/20 dark:hover:bg-white/10"
          >
            Try the analyzer
          </Link>
        </div>
      </section>

      <section className="mt-16 grid gap-4 sm:grid-cols-3">
        {steps.map((step) => (
          <div
            key={step.title}
            className="rounded-xl border border-black/10 p-5 dark:border-white/10"
          >
            <h2 className="text-sm font-semibold">{step.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
              {step.body}
            </p>
          </div>
        ))}
      </section>
    </main>
  );
}
