import { type NextRequest } from "next/server";
import { completeAuth } from "@/lib/supabase/complete-auth";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  return completeAuth(request, {
    code: searchParams.get("code"),
    tokenHash: searchParams.get("token_hash"),
    type: searchParams.get("type"),
    next: searchParams.get("next"),
  });
}
