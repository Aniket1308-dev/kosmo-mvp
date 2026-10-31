import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

const ROLE_HOME: Record<string, string> = {
  student: '/student',
  teacher: '/teacher',
  hod: '/hod',
};
const ROLE_AREAS = Object.values(ROLE_HOME);

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // Redirects must carry any refreshed session cookies along
  const redirectTo = (path: string) => {
    const redirect = NextResponse.redirect(new URL(path, request.url));
    response.cookies.getAll().forEach((c) => redirect.cookies.set(c));
    return redirect;
  };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  const path = request.nextUrl.pathname;

  // Not signed in: only /login is allowed
  if (!user) {
    return path === '/login' ? response : redirectTo('/login');
  }

  // Signed in: look up the role
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();
  const home = profile ? ROLE_HOME[profile.role] : undefined;

  // Signed in but no usable role
  if (!home) {
    return path === '/login' ? response : redirectTo('/login');
  }

  // Already signed in: skip the login page and the root page
  if (path === '/login' || path === '/') {
    return redirectTo(home);
  }

  // Keep each role inside its own area
  const area = ROLE_AREAS.find((p) => path === p || path.startsWith(p + '/'));
  if (area && area !== home) {
    return redirectTo(home);
  }

  return response;
}

export const config = {
  // Skip Next.js internals and static files such as your logo images
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)',
  ],
};