import { cn } from "@shared/utils/cn";
import { servdWordmarkNavUrl } from "@ui/assets/logos";

interface AuthTopBarProps {
  onContactSupport?: () => void;
  onLoginOrSignup?: () => void;
  loginLabel?: string;
  className?: string;
}

export function AuthTopBar({
  onContactSupport,
  onLoginOrSignup,
  loginLabel = "Log in",
  className,
}: Readonly<AuthTopBarProps>) {
  return (
    <header
      className={cn(
        "flex items-center justify-between w-full py-[12px] px-[16px] md:h-[72px] md:py-[20px] md:px-[78px] bg-[var(--color-panel-bg)] border-b border-[var(--color-border-subtle)]",
        className,
      )}
    >
      {/* Servd wordmark */}
      <img
        src={servdWordmarkNavUrl}
        alt="Servd"
        className="h-[20.578px] w-auto"
      />

      {/* Right nav */}
      <div className="flex items-center gap-6">
        <span className="hidden md:inline text-[14px] leading-5 text-[var(--color-text-muted)]">
          Need help?{" "}
          <button
            type="button"
            onClick={onContactSupport}
            className="text-[var(--color-brand-primary)] hover:underline font-medium"
          >
            Contact support
          </button>
        </span>
        <button
          type="button"
          onClick={onLoginOrSignup}
          className="inline-flex items-center h-10 px-5 rounded-pill border border-[var(--color-border-strong)] text-[14px] font-medium text-[var(--color-text-primary)] hover:bg-[var(--color-page-bg)] transition-colors"
        >
          {loginLabel}
        </button>
      </div>
    </header>
  );
}
