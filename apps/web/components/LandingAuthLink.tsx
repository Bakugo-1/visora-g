"use client";

import { useAuth } from "@clerk/nextjs";
import Link from "next/link";
import type { ReactNode } from "react";

interface LandingAuthLinkProps {
  className: string;
  signedOutHref: string;
  signedInHref?: string;
  signedInLabel?: ReactNode;
  hideWhenSignedIn?: boolean;
  children: ReactNode;
}

export function LandingAuthLink({
  className,
  signedOutHref,
  signedInHref = "/auth/continue",
  signedInLabel = "Continue",
  hideWhenSignedIn = false,
  children,
}: LandingAuthLinkProps) {
  const { isLoaded, isSignedIn } = useAuth();
  if (!isLoaded || (isSignedIn && hideWhenSignedIn)) return null;

  return (
    <Link className={className} href={isSignedIn ? signedInHref : signedOutHref}>
      {isSignedIn ? signedInLabel : children}
    </Link>
  );
}
