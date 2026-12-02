import { AuthenticateWithRedirectCallback } from "@clerk/nextjs";

export default function RegisterSsoCallbackPage() {
  return <AuthenticateWithRedirectCallback />;
}
