import { createRemoteJWKSet, jwtVerify, type JWTPayload } from "jose";
import { env } from "cloudflare:workers";
import { oauthNonceMatches } from "./oauth-nonce";
import {
  isVerifiedEmailClaim,
  type SocialProvider,
  type VerifiedSocialIdentity,
} from "./social-identity";

export type { SocialProvider, VerifiedSocialIdentity } from "./social-identity";
export {
  isSocialProvider,
  isVerifiedEmailClaim,
  socialSubjectId,
} from "./social-identity";

export class SocialAuthError extends Error {
  constructor(message = "The sign-in token could not be verified.") {
    super(message);
    this.name = "SocialAuthError";
  }
}

const GOOGLE_ISSUERS = ["https://accounts.google.com", "accounts.google.com"];
const APPLE_ISSUER = "https://appleid.apple.com";
const GOOGLE_JWKS = createRemoteJWKSet(
  new URL("https://www.googleapis.com/oauth2/v3/certs"),
);
const APPLE_JWKS = createRemoteJWKSet(
  new URL("https://appleid.apple.com/auth/keys"),
);
const REQUIRED_CLAIMS = ["exp", "iat", "sub"];

function workerEnv(): {
  GOOGLE_CLIENT_ID?: string;
  APPLE_CLIENT_ID?: string;
} {
  return env as unknown as {
    GOOGLE_CLIENT_ID?: string;
    APPLE_CLIENT_ID?: string;
  };
}

export function googleClientId(): string | undefined {
  return workerEnv().GOOGLE_CLIENT_ID?.trim() || undefined;
}

export function appleClientId(): string | undefined {
  return workerEnv().APPLE_CLIENT_ID?.trim() || undefined;
}

export async function verifySocialIdToken(
  provider: SocialProvider,
  idToken: string,
  expectedNonce: string,
): Promise<VerifiedSocialIdentity> {
  if (provider === "google") {
    return verifyGoogleIdToken(idToken, expectedNonce);
  }
  return verifyAppleIdToken(idToken, expectedNonce);
}

async function verifyGoogleIdToken(
  idToken: string,
  expectedNonce: string,
): Promise<VerifiedSocialIdentity> {
  const audience = googleClientId();
  if (!audience) {
    throw new SocialAuthError("Google sign-in is not configured.");
  }
  let payload: JWTPayload;
  try {
    ({ payload } = await jwtVerify(idToken, GOOGLE_JWKS, {
      audience,
      issuer: GOOGLE_ISSUERS,
      clockTolerance: 60,
      requiredClaims: REQUIRED_CLAIMS,
    }));
  } catch {
    throw new SocialAuthError("The Google sign-in token is invalid.");
  }
  assertNonce(payload, expectedNonce, "google");
  if (typeof payload.sub !== "string" || !payload.sub.trim()) {
    throw new SocialAuthError("The Google sign-in token is invalid.");
  }
  const email = typeof payload.email === "string" ? payload.email.trim() : "";
  const emailVerified = isVerifiedEmailClaim(payload.email_verified);
  const displayName =
    typeof payload.name === "string" ? payload.name.trim() : "";
  return {
    provider: "google",
    subject: payload.sub.trim(),
    ...(email ? { email } : {}),
    emailVerified,
    ...(displayName ? { displayName } : {}),
  };
}

async function verifyAppleIdToken(
  idToken: string,
  expectedNonce: string,
): Promise<VerifiedSocialIdentity> {
  const audience = appleClientId();
  if (!audience) {
    throw new SocialAuthError("Apple sign-in is not configured.");
  }
  let payload: JWTPayload;
  try {
    ({ payload } = await jwtVerify(idToken, APPLE_JWKS, {
      issuer: APPLE_ISSUER,
      audience,
      clockTolerance: 60,
      requiredClaims: REQUIRED_CLAIMS,
    }));
  } catch {
    throw new SocialAuthError("The Apple sign-in token is invalid.");
  }
  assertNonce(payload, expectedNonce, "apple");
  if (typeof payload.sub !== "string" || !payload.sub.trim()) {
    throw new SocialAuthError("The Apple sign-in token is invalid.");
  }
  const email = typeof payload.email === "string" ? payload.email.trim() : "";
  const emailVerified = isVerifiedEmailClaim(payload.email_verified);
  return {
    provider: "apple",
    subject: payload.sub.trim(),
    ...(email ? { email } : {}),
    emailVerified,
  };
}

function assertNonce(
  payload: JWTPayload,
  expectedNonce: string,
  provider: SocialProvider,
): void {
  if (oauthNonceMatches(expectedNonce, payload.nonce)) return;
  throw new SocialAuthError(
    provider === "google"
      ? "The Google sign-in token is invalid."
      : "The Apple sign-in token is invalid.",
  );
}
