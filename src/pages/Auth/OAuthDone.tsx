import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '@/auth/AuthContext';
import { M3CookieLoader } from '@/components/ui/shapes';
import { AFTER_LOGIN_KEY } from '@/auth/afterLogin';

// OAuthDone is the landing page for both Google + GitHub callbacks. The
// API issues a 302 to `/auth/done?linked=<provider>#access=<token>`; we
// read the fragment (never sent to servers / logs), hand it to the auth
// context, then navigate to /. The refresh cookie is already in place
// from the API callback's Set-Cookie response.
/** The access token the sign-in redirect put in the URL fragment. */
function callbackToken() {
  const fragment = window.location.hash.startsWith('#') ? window.location.hash.slice(1) : window.location.hash;
  return new URLSearchParams(fragment).get('access');
}

export default function OAuthDone() {
  const navigate = useNavigate();
  const { hydrateFromAccessToken } = useAuth();
  const [error, setError] = useState<string | null>(() => (callbackToken() ? null : 'No access token in callback'));
  // React 19 / StrictMode runs effects twice in dev. The second pass
  // would see an already-cleared fragment and show "no access token".
  // A ref-guard makes the effect idempotent.
  const startedRef = useRef(false);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    const token = callbackToken();
    const linked = new URLSearchParams(window.location.search).get('linked');
    if (!token) return; // the error shows from the first render
    // Clear both fragment + query so the token doesn't linger.
    window.history.replaceState(null, '', '/auth/done');
    hydrateFromAccessToken(token)
      .then(() => {
        if (linked) {
          toast.success(`Linked ${linked} to your account`);
        }
        // Back to the page that asked for sign-in (e.g. connecting an app).
        const next = sessionStorage.getItem(AFTER_LOGIN_KEY);
        sessionStorage.removeItem(AFTER_LOGIN_KEY);
        navigate(next && next.startsWith('/') && !next.startsWith('//') ? next : '/', { replace: true });
      })
      .catch((err: unknown) => setError(err instanceof Error ? err.message : 'Sign-in failed'));
  }, [hydrateFromAccessToken, navigate]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 text-muted-foreground">
      {error ? (
        <>
          <div className="serif text-base text-destructive">{error}</div>
          <button
            onClick={() => navigate('/signin', { replace: true })}
            className="mono label-kicker text-xs underline"
          >
            try again
          </button>
        </>
      ) : (
        <>
          <M3CookieLoader size="xl" tone="primary" />
        </>
      )}
    </div>
  );
}
