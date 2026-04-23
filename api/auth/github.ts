// GitHub OAuth proxy for Sveltia/Decap CMS
// Vercel serverless function — runs at /api/auth/github and /api/auth/github/callback
//
// Flow (per Decap docs):
//   1. User clicks "Login with GitHub" in CMS admin
//   2. Browser redirects to /api/auth/github?provider=github (this endpoint)
//   3. We redirect to GitHub OAuth authorize URL
//   4. GitHub redirects back to /api/auth/github/callback?code=...
//   5. We exchange the code for an access_token, then postMessage it back to the opener window
//
// Required env vars (set in Vercel dashboard → Settings → Environment Variables):
//   GITHUB_CLIENT_ID      — from GitHub OAuth App
//   GITHUB_CLIENT_SECRET  — from GitHub OAuth App
//   GITHUB_SCOPE          — defaults to "repo,user" (full control of repos for commits)
//
// GitHub OAuth App settings:
//   Homepage URL:  https://bmf-preview.vercel.app
//   Callback URL:  https://bmf-preview.vercel.app/api/auth/github/callback

export const config = { runtime: 'edge' };

const GITHUB_CLIENT_ID = process.env.GITHUB_CLIENT_ID ?? '';
const GITHUB_CLIENT_SECRET = process.env.GITHUB_CLIENT_SECRET ?? '';
const GITHUB_SCOPE = process.env.GITHUB_SCOPE ?? 'repo,user';

export default async function handler(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const path = url.pathname;

  if (!GITHUB_CLIENT_ID || !GITHUB_CLIENT_SECRET) {
    return new Response(
      'OAuth not configured. Set GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET env vars in Vercel.',
      { status: 500, headers: { 'content-type': 'text/plain' } }
    );
  }

  // ── Step 2 → 3: Initial auth kickoff ────────────────────────────────
  if (path === '/api/auth/github' || path === '/api/auth/github/') {
    const provider = url.searchParams.get('provider') ?? 'github';
    const redirectUri = `${url.origin}/api/auth/github/callback`;
    const state = crypto.randomUUID();

    const ghAuthUrl = new URL('https://github.com/login/oauth/authorize');
    ghAuthUrl.searchParams.set('client_id', GITHUB_CLIENT_ID);
    ghAuthUrl.searchParams.set('redirect_uri', redirectUri);
    ghAuthUrl.searchParams.set('scope', GITHUB_SCOPE);
    ghAuthUrl.searchParams.set('state', state);

    // Cookie to verify state on callback (CSRF protection)
    return new Response(null, {
      status: 302,
      headers: {
        'location': ghAuthUrl.toString(),
        'set-cookie': `bmf_oauth_state=${state}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=600`,
      },
    });
  }

  // ── Step 4 → 5: OAuth callback — exchange code for token ────────────
  if (path === '/api/auth/github/callback') {
    const code = url.searchParams.get('code');
    const state = url.searchParams.get('state');

    const cookie = req.headers.get('cookie') ?? '';
    const savedState = /bmf_oauth_state=([^;]+)/.exec(cookie)?.[1];

    if (!code || !state || state !== savedState) {
      return renderPostMessage({
        ok: false,
        error: 'Invalid OAuth state. Please retry login.',
      });
    }

    // Exchange code for access_token
    const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: {
        'accept': 'application/json',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        client_id: GITHUB_CLIENT_ID,
        client_secret: GITHUB_CLIENT_SECRET,
        code,
      }),
    });

    const tokenData = (await tokenRes.json()) as {
      access_token?: string;
      error?: string;
      error_description?: string;
    };

    if (!tokenData.access_token) {
      return renderPostMessage({
        ok: false,
        error: tokenData.error_description ?? tokenData.error ?? 'OAuth exchange failed',
      });
    }

    return renderPostMessage({
      ok: true,
      provider: 'github',
      token: tokenData.access_token,
    });
  }

  return new Response('Not found', { status: 404 });
}

/**
 * Send token back to opener window via postMessage — the protocol
 * expected by Decap/Sveltia CMS.
 */
function renderPostMessage(payload: {
  ok: boolean;
  provider?: string;
  token?: string;
  error?: string;
}): Response {
  const message = payload.ok
    ? `authorization:${payload.provider}:success:${JSON.stringify({ token: payload.token, provider: payload.provider })}`
    : `authorization:github:error:${JSON.stringify({ error: payload.error })}`;

  const html = `<!DOCTYPE html>
<html><head><title>Authorizing…</title></head>
<body>
<script>
  (function() {
    function send() {
      if (!window.opener) { document.body.innerText = 'No opener window.'; return; }
      window.opener.postMessage(${JSON.stringify(message)}, '*');
    }
    window.addEventListener('message', function(e) {
      if (e.data === 'authorizing:github') send();
    });
    send();
    setTimeout(function() { window.close(); }, 1200);
  })();
</script>
<p style="font-family:sans-serif;padding:40px;color:#888">
  ${payload.ok ? 'Login successful. Closing…' : 'Error: ' + (payload.error ?? 'Unknown')}
</p>
</body></html>`;

  return new Response(html, {
    status: 200,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'set-cookie': 'bmf_oauth_state=; Path=/; Max-Age=0',
    },
  });
}
