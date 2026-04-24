// GitHub OAuth start endpoint — /api/auth/github
export const config = { runtime: 'edge' };

const GITHUB_CLIENT_ID = process.env.GITHUB_CLIENT_ID ?? '';
const GITHUB_SCOPE = process.env.GITHUB_SCOPE ?? 'repo,user';

export default async function handler(req: Request): Promise<Response> {
  if (!GITHUB_CLIENT_ID) {
    return new Response('GITHUB_CLIENT_ID not configured', {
      status: 500,
      headers: { 'content-type': 'text/plain' },
    });
  }

  const url = new URL(req.url);
  const redirectUri = `${url.origin}/api/auth/github/callback`;
  const state = crypto.randomUUID();

  const ghAuthUrl = new URL('https://github.com/login/oauth/authorize');
  ghAuthUrl.searchParams.set('client_id', GITHUB_CLIENT_ID);
  ghAuthUrl.searchParams.set('redirect_uri', redirectUri);
  ghAuthUrl.searchParams.set('scope', GITHUB_SCOPE);
  ghAuthUrl.searchParams.set('state', state);

  return new Response(null, {
    status: 302,
    headers: {
      'location': ghAuthUrl.toString(),
      'set-cookie': `bmf_oauth_state=${state}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=600`,
    },
  });
}
