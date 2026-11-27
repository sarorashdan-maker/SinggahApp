import { NextRequest } from "next/server";
import { DEMO_USERS } from "@/lib/mock/seedData";
import { isServiceRoleConfigured } from "@/lib/supabase/admin";
import { isSupabaseEnvConfigured } from "@/lib/supabase/client";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { MockDataSource } from "./mock";
import { SupabaseDataSource } from "./supabase";
import { DataSource } from "./types";

let cachedSource: DataSource | null = null;

export function getDataSource(): DataSource {
  if (!cachedSource) {
    cachedSource =
      isSupabaseEnvConfigured() && isServiceRoleConfigured()
        ? new SupabaseDataSource()
        : new MockDataSource();
  }
  return cachedSource;
}

/**
 * Resolves the authenticated user ID (from Supabase session in live mode,
 * or `x-demo-user-id` header / `kq_demo_user` cookie in mock mode) and optional mock clock.
 */
export async function resolveRequestContext(request: NextRequest): Promise<{
  userId: string;
  now: Date;
}> {
  const ds = getDataSource();

  // Optional mock clock override (only honored when dev tools or mock mode active)
  const mockClockHeader =
    request.headers.get("x-mock-clock") ||
    request.cookies.get("kq_mock_clock")?.value;
  let now = new Date();
  if (mockClockHeader && ds.mode === "mock") {
    const parsed = new Date(mockClockHeader);
    if (!Number.isNaN(parsed.getTime())) now = parsed;
  }

  if (ds.mode === "supabase") {
    const supabase = await getSupabaseServerClient();
    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user?.id) {
        return { userId: user.id, now };
      }
    }
  }

  const demoUserId =
    request.headers.get("x-demo-user-id") ||
    request.cookies.get("kq_demo_user")?.value ||
    DEMO_USERS.guest;

  return { userId: demoUserId, now };
}
