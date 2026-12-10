import { forwardRef } from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-semibold transition-all duration-200 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98] [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "bg-ocean-500 text-white shadow-soft hover:bg-ocean-600 hover:shadow-lift",
        secondary: "bg-white text-navy shadow-soft ring-1 ring-navy/10 hover:ring-navy/20 hover:shadow-lift",
        teal: "bg-teal-brand text-white shadow-soft hover:brightness-95",
        ghost: "text-navy hover:bg-navy/5",
        glass: "bg-white/15 text-white ring-1 ring-white/30 backdrop-blur-md hover:bg-white/25",
        danger: "bg-red-600 text-white hover:bg-red-700",
        outline: "ring-1 ring-navy/15 text-navy hover:bg-navy/5",
        link: "text-ocean-600 underline-offset-4 hover:underline rounded-none px-0",
      },
      size: {
        sm: "h-9 px-4 text-sm",
        md: "h-11 px-5 text-sm",
        lg: "h-13 px-7 text-base",
        icon: "size-10",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild, loading, children, disabled, type, ...props }, ref) => {
    if (asChild) {
      return <Slot ref={ref} className={cn(buttonVariants({ variant, size }), className)} {...props}>{children}</Slot>;
    }
    return (
      <button ref={ref} type={type ?? "button"} disabled={disabled || loading} className={cn(buttonVariants({ variant, size }), className)} {...props}>
        {loading && <Loader2 className="animate-spin" aria-hidden />}
        {children}
      </button>
    );
  },
);
Button.displayName = "Button";
export { buttonVariants };
