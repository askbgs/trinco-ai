import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium [&_svg]:size-3", {
  variants: {
    variant: {
      default: "bg-ocean-50 text-ocean-700 ring-1 ring-ocean-500/15",
      teal: "bg-teal-50 text-teal-700 ring-1 ring-teal-500/20",
      sand: "bg-sand-200 text-navy/80",
      warning: "bg-amber-50 text-amber-800 ring-1 ring-amber-500/25",
      success: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-500/20",
      dark: "bg-navy/80 text-white backdrop-blur",
      glass: "bg-white/85 text-navy backdrop-blur shadow-sm",
      danger: "bg-red-50 text-red-700 ring-1 ring-red-500/20",
    },
  },
  defaultVariants: { variant: "default" },
});

export function Badge({ className, variant, ...props }: React.HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
