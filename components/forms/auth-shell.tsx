import { HeroScene } from "@/components/home/hero-scene";

export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="relative hidden overflow-hidden lg:block">
        <HeroScene />
        <div className="absolute inset-0 bg-gradient-to-t from-navy/70 to-transparent" />
      </div>
      <div className="flex items-center justify-center px-4 pb-12 pt-28">
        <div className="w-full max-w-md">
          <h1 className="font-display text-3xl font-semibold">{title}</h1>
          <p className="mt-2 text-navy/60">{subtitle}</p>
          <div className="mt-8 rounded-2xl bg-white p-6 shadow-soft ring-1 ring-navy/5 sm:p-8">{children}</div>
        </div>
      </div>
    </div>
  );
}
