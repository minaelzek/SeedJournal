import {
  createOauthNonce,
  oauthNonceSetCookieHeader,
} from "@/lib/auth/oauth-nonce";
import { apiJson, withApi } from "../../_shared/http";

export const GET = withApi(async () => {
  const nonce = createOauthNonce();
  return apiJson(
    { nonce },
    { headers: { "Set-Cookie": oauthNonceSetCookieHeader(nonce) } },
  );
});
