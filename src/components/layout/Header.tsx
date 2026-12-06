import type { Copy } from "@/content/en";
import { ShieldMarkIcon } from "@/components/ui/Icons";

export function Header({ copy }: { copy: Copy }) {
  return (
    <header className="border-b border-border bg-surface">
      <div className="mx-auto flex min-h-[64px] max-w-[1120px] flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2.5">
          <ShieldMarkIcon className="h-7 w-7 shrink-0 text-primary" />
          <div>
            <span className="block text-[1.1rem] font-bold leading-tight text-text">
              {copy.header.wordmark}
            </span>
            <span className="block text-[0.82rem] text-text-secondary leading-tight">
              {copy.header.tagline}
            </span>
          </div>
        </div>

        <nav aria-label="Primary navigation" className="flex items-center gap-4 text-[0.94rem]">
          <a
            href="#how-it-works"
            className="inline-flex min-h-[44px] items-center font-semibold text-primary hover:text-primary-hover hover:underline"
          >
            {copy.header.howItWorksLink}
          </a>
          <a
            href="#privacy-footer"
            className="inline-flex min-h-[44px] items-center font-semibold text-primary hover:text-primary-hover hover:underline"
          >
            {copy.header.privacyLink}
          </a>
        </nav>
      </div>
    </header>
  );
}
