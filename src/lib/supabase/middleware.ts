import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

function applyPrivateHeaders(target: NextResponse) {
  target.headers.set("X-Robots-Tag", "noindex, nofollow");
  target.headers.set("Cache-Control", "private, no-store");
  return target;
}

function redirectWithCookies(destination: URL, sourceResponse: NextResponse) {
  const redirect = NextResponse.redirect(destination);
  sourceResponse.cookies.getAll().forEach(cookie => redirect.cookies.set(cookie));
  return applyPrivateHeaders(redirect);
}

export async function updateSupabaseSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  const pathname = request.nextUrl.pathname;
  const isAdminPath = pathname === "/admin" || pathname.startsWith("/admin/");
  const isStaffPath = pathname === "/staff" || pathname.startsWith("/staff/");
  if (!isAdminPath && !isStaffPath) return response;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    applyPrivateHeaders(response);
    if (pathname === "/staff/login") {
      return applyPrivateHeaders(NextResponse.redirect(new URL("/admin/login", request.url)));
    }
    if (pathname === "/staff/dashboard") {
      return applyPrivateHeaders(NextResponse.redirect(new URL("/admin", request.url)));
    }
    if (isAdminPath && pathname !== "/admin/login") {
      return applyPrivateHeaders(NextResponse.redirect(new URL("/admin/login?error=configuration", request.url)));
    }
    return response;
  }

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value),
        );
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
      },
    },
  });

  const { data: { user } } = await supabase.auth.getUser();
  applyPrivateHeaders(response);

  if (pathname === "/staff/login") {
    return redirectWithCookies(new URL("/admin/login", request.url), response);
  }
  if (pathname === "/staff/dashboard") {
    return redirectWithCookies(new URL("/admin", request.url), response);
  }
  if (isStaffPath) {
    return response;
  }

  const loginPath = pathname === "/admin/login";
  const changePasswordPath = pathname === "/admin/change-password";
  const loginError = request.nextUrl.searchParams.get("error");
  const mustChangePassword = user?.app_metadata?.must_change_password === true;

  if (!user && !loginPath) {
    return redirectWithCookies(new URL("/admin/login", request.url), response);
  }
  if (user && mustChangePassword && !changePasswordPath && !["unauthorized", "inactive"].includes(loginError || "")) {
    return redirectWithCookies(new URL("/admin/change-password", request.url), response);
  }
  if (user && !mustChangePassword && changePasswordPath) {
    return redirectWithCookies(new URL("/admin", request.url), response);
  }
  if (user && !mustChangePassword && loginPath && !["unauthorized", "inactive"].includes(loginError || "")) {
    return redirectWithCookies(new URL("/admin", request.url), response);
  }
  return response;
}
