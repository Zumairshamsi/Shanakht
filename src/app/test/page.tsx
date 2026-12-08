"use client";

import { useState, type ChangeEvent } from "react";

export default function TestHarnessPage() {
  const [result, setResult] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setLoading(true);
    setError("");
    setResult("");

    try {
      const form = new FormData();
      form.append("file", file);
      form.append(
        "type",
        file.type.startsWith("audio/")
          ? "audio"
          : file.type.startsWith("video/")
            ? "video"
            : "image",
      );

      const res = await fetch("/api/analyze", { method: "POST", body: form });
      const data = await res.json();

      if (!res.ok) {
        setError(`${data.code ?? res.status}: ${data.error ?? "Request failed"}`);
      } else {
        setResult(JSON.stringify(data, null, 2));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto max-w-3xl p-8">
      <h1 className="text-2xl font-semibold">/api/analyze test harness</h1>
      <p className="mt-2 text-sm text-neutral-500">
        Person 1 QA tool. Upload media to hit the real endpoint. Reference samples are read
        from <code>/public/samples/me</code> or Person 2&apos;s <code>/api/samples</code>.
      </p>

      <input
        type="file"
        accept="image/*,audio/*"
        onChange={handleFile}
        className="mt-6 block text-sm"
      />

      {loading && <p className="mt-4 text-sm">Analyzing…</p>}

      {error && (
        <pre className="mt-4 whitespace-pre-wrap rounded bg-red-50 p-4 text-sm text-red-700">
          {error}
        </pre>
      )}

      {result && (
        <pre className="mt-4 overflow-auto rounded bg-neutral-900 p-4 text-xs text-neutral-100">
          {result}
        </pre>
      )}
    </main>
  );
}
