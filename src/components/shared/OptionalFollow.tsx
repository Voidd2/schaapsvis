import { lazy, Suspense } from "react";

// The optional invitation is only relevant after a successful signup.
// Never let an unavailable social widget disable the actual form.
const Invitation = lazy(() => import("./SignupFacebookFollow")
  .then(({ SignupFacebookFollow }) => ({ default: SignupFacebookFollow }))
  .catch(() => ({ default: () => <></> })));

export function OptionalFollow(props: { locale: string; compact?: boolean }) {
  return <Suspense fallback={null}><Invitation {...props} /></Suspense>;
}
