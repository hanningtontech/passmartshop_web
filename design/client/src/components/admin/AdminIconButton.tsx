import { ButtonHTMLAttributes, forwardRef } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type AdminIconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  "aria-label": string;
  variant?: "outline" | "destructive" | "default" | "ghost" | "secondary" | "link";
  tone?: "neutral" | "danger";
};

export const AdminIconButton = forwardRef<HTMLButtonElement, AdminIconButtonProps>(
  function AdminIconButton(
    { className, tone = "neutral", variant = "outline", children, ...props },
    ref
  ) {
    return (
      <Button
        ref={ref}
        type="button"
        variant={variant}
        size="default"
        className={cn(
          "min-h-11 min-w-11 p-0 shrink-0",
          tone === "neutral" &&
            "bg-slate-700 hover:bg-slate-600 border-slate-600 text-slate-200",
          tone === "danger" &&
            "bg-red-900/80 hover:bg-red-800 border-red-700 text-red-200",
          className
        )}
        {...props}
      >
        {children}
      </Button>
    );
  }
);
