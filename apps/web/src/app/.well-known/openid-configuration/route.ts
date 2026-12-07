import { NextRequest, NextResponse } from 'next/server';

export async function GET(req: NextRequest) {
  const origin = req.nextUrl.origin;
  return NextResponse.json({
    issuer: origin,
    authorization_endpoint: `${origin}/api/v1/auth/oauth/demo`,
    token_endpoint: `${origin}/api/v1/auth/login`,
    userinfo_endpoint: `${origin}/api/v1/users/me`,
    jwks_uri: `${origin}/api/v1/auth/jwks.json`,
    response_types_supported: ['code'],
    code_challenge_methods_supported: ['S256'],
  });
}
