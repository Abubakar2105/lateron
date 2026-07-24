import { withAuth } from "@kinde-oss/kinde-auth-nextjs/middleware";


export default withAuth({
  isReturnToCurrentPage: true,
});

export const config = {
  // Only run auth on protected route groups. Everything else (public pages,
  // and crucially non-existent paths) skips the proxy so Next.js filesystem
  // routing can return a real 404 instead of a 307 redirect to login.
  matcher: ["/dashboard/:path*", "/project/:path*"],
};
