import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export async function GET() {
  return NextResponse.json({
    ok: true,
    groqConfigured: Boolean(process.env.GROQ_API_KEY),
    orchestrator: process.env.AGENT_ORCHESTRATOR !== "off",
    supabaseConfigured: isSupabaseConfigured(),
    time: new Date().toISOString(),
  });
}
