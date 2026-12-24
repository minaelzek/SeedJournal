import { allowDevAuth } from "@/lib/auth/dev-auth";
import { previewGardenEnabled } from "@/lib/auth/preview";
import { appleClientId, googleClientId } from "@/lib/auth/social";

export interface WelcomeAuthProviders {
  google: { enabled: boolean; clientId?: string };
  apple: { enabled: boolean; clientId?: string };
  localGarden: boolean;
  previewGarden: boolean;
}

/**
 * Server-resolved welcome sign-in flags. Production never enables the local
 * garden; loopback development does, without a client fetch waterfall.
 */
export function resolveWelcomeAuthProviders(): WelcomeAuthProviders {
  const google = googleClientId();
  const apple = appleClientId();
  return {
    google: google ? { enabled: true, clientId: google } : { enabled: false },
    apple: apple ? { enabled: true, clientId: apple } : { enabled: false },
    localGarden: allowDevAuth(),
    previewGarden: previewGardenEnabled(),
  };
}
