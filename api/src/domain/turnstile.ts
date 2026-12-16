export type TurnstileVerifier = (token: string) => Promise<boolean>;

interface SiteverifyResponse {
  success?: boolean;
}

/** Verifikasi token Turnstile tanpa meneruskan IP pengguna ke Cloudflare. */
export function createTurnstileVerifier(secretKey: string): TurnstileVerifier {
  return async (token: string): Promise<boolean> => {
    if (!token || !secretKey) return false;
    try {
      const body = new URLSearchParams({
        secret: secretKey,
        response: token,
      });
      const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body,
        signal: AbortSignal.timeout(5000),
      });
      if (!res.ok) return false;
      const json = (await res.json()) as SiteverifyResponse;
      return json.success === true;
    } catch {
      return false;
    }
  };
}
