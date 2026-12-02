import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

const protectedRoutes = ["/home", "/learn", "/practice", "/ai", "/community", "/notifications", "/onboarding", "/auth/continue"];

export default clerkMiddleware(async (auth, request) => {
  const pathname = request.nextUrl.pathname;
  const { userId } = await auth();
  if (userId && (pathname === "/login" || pathname === "/register")) {
    return NextResponse.redirect(new URL("/auth/continue", request.url));
  }
  const isProtectedRoute = protectedRoutes.some((route) => pathname === route || pathname.startsWith(`${route}/`));
  if (isProtectedRoute) await auth.protect();
});

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/__clerk/:path*",
    "/(api|trpc)(.*)",
  ],
};
