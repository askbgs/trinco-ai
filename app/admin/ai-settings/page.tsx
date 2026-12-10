import { requireAdminPage } from "@/lib/auth/guards";
import { describeProviders, getAiConfig, isConfigUsable } from "@/lib/ai/settings";
import { AiSettingsForm } from "@/components/admin/ai-settings-form";

export default async function AiSettingsPage() {
  await requireAdminPage();
  const [cfg, providers] = await Promise.all([getAiConfig(), describeProviders()]);
  return (
    <div>
      <h1 className="font-display text-3xl font-semibold">AI model settings</h1>
      <p className="mb-6 mt-1 text-sm text-navy/60">
        Choose the provider and model used by the AI assistant, trip planner, recommendations and trip stories. Changes apply to all users within 30 seconds.
      </p>
      <AiSettingsForm
        active={{ provider: cfg.provider, model: cfg.model, usable: isConfigUsable(cfg), configSource: cfg.configSource }}
        providers={providers.map((p) => ({ id: p.id, label: p.label, help: p.help, envKey: p.envKey, keySource: p.keySource, keyLast4: p.keyLast4, baseUrl: p.baseUrl, keyRequiredForModels: p.keyRequiredForModels }))}
      />
    </div>
  );
}
