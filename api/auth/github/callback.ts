// GitHub OAuth callback — /api/auth/github/callback
export const config = { runtime: 'edge' };

const GITHUB_CLIENT_ID = process.env.GITHUB_CLIENT_ID ?? '';
const GITHUB_CLIENT_SECRET = process.env.GITHUB_CLIENT_SECRET ?? '';

export default async function handler(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');

  const cookie = req.headers.get('cookie') ?? '';
  const savedState = /bmf_oauth_state=([^;]+)/.exec(cookie)?.[1];

  if (!code || !state || state !== savedState) {
    return renderPostMessage({ ok: false, error: 'Invalid OAuth state. Please retry login.' });
  }

  if (!GITHUB_CLIENT_ID || !GITHUB_CLIENT_SECRET) {
    return renderPostMessage({ ok: false, error: 'OAuth env vars not configured' });
  }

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
