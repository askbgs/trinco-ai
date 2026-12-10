import "server-only";
import { getProviderCredential } from "./settings";
import { PROVIDER_META, type AiProviderId } from "./providers";

/** Combines what the admin typed (unsaved) with saved / env credentials for that provider. */
export async function resolveForAdmin(provider: AiProviderId, apiKey?: string | null, baseUrl?: string | null) {
  const cred = await getProviderCredential(provider);
  return {
    apiKey: apiKey || cred.apiKey,
    baseUrl: (baseUrl || cred.baseUrl || PROVIDER_META[provider].defaultBaseUrl || null)?.replace(/\/$/, "") ?? null,
  };
}
