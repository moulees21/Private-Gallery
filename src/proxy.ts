import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getPublicSupabaseEnv } from "@/lib/env";

const SIGNED_OUT_PAGES = ["/login", "/signup", "/forgot-password"];
const PUBLIC_PAGES = [...SIGNED_OUT_PAGES, "/auth/callback"];

/** Refreshes the session cookie and keeps signed-out visitors on the auth pages. */
export async function proxy(request: NextRequest) {
  const { url, anonKey } = getPublicSupabaseEnv();
  const { pathname } = request.nextUrl;
  let response = NextResponse.next({ request });
  let signedIn = false;

  if (url && anonKey) {
    const supabase = createServerClient(url, anonKey, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (cookiesToSet, headers) => {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
          Object.entries(headers ?? {}).forEach(([k, v]) => response.headers.set(k, v));
        },
      },
    });
    // getClaims verifies the token; getSession alone would trust the cookie.
    const { data } = await supabase.auth.getClaims();
    signedIn = Boolean(data?.claims);
  }

  const redirectTo = (path: string) => {
    const redirect = NextResponse.redirect(new URL(path, request.url));
    response.cookies.getAll().forEach((c) => redirect.cookies.set(c));
    return redirect;
  };

  if (!signedIn && !PUBLIC_PAGES.includes(pathname)) return redirectTo("/login");
  if (signedIn && SIGNED_OUT_PAGES.includes(pathname)) return redirectTo("/");
  return response;
}

export const config = {
  // Static files, the service worker, the manifest and the cron job (which has its own secret) skip this.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|sw.js|manifest.webmanifest|offline.html|wishes.js|icons/|api/cron/).*)"],
};
