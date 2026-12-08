import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    ok: true,
    groqConfigured: Boolean(process.env.GROQ_API_KEY),
    orchestrator: process.env.AGENT_ORCHESTRATOR !== "off",
    time: new Date().toISOString(),
  });
}
