import { cn } from "@/lib/utils/cn";

type ButtonProps = {
  children: React.ReactNode;
  className?: string;
  variant?: "primary" | "ghost";
  type?: "button" | "submit";
  onClick?: () => void;
  disabled?: boolean;
  title?: string;
};

export function Button({
  children,
  className,
  variant = "primary",
  type = "button",
  onClick,
  disabled = false,
  title,
}: ButtonProps) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={cn(
        "inline-flex h-9 items-center justify-center rounded-lg px-3.5 text-sm font-medium transition-[background-color,border-color,color,box-shadow,transform] duration-150 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50",
        variant === "primary" &&
          "bg-accent text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-400/30",
        variant === "ghost" &&
          "border border-border bg-surface text-gray-200 hover:border-indigo-400/25 hover:bg-surface-muted",
        className,
      )}
    >
      {children}
    </button>
  );
}
