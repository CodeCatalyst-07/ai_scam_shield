import type { Copy } from "@/content/types";

const REPO_URL = "https://github.com/CodeCatalyst-07/ai_scam_shield.git";

export function Footer({ copy }: { copy: Copy }) {
  return (
    <footer
      id="privacy-footer"
      className="mt-12 border-t border-border bg-surface text-[0.92rem] text-text-secondary"
    >
      <div className="mx-auto max-w-[1120px] px-4 py-8 sm:px-6 space-y-4">
        <div className="space-y-1">
          <p className="font-semibold text-text">{copy.footer.guidanceLine}</p>
          <p>{copy.footer.privacyLine}</p>
          <p>{copy.footer.devicePrefsNote}</p>
        </div>

        <details className="rounded-[var(--radius-control)] border border-border bg-bg px-4 py-3">
          <summary className="cursor-pointer font-semibold text-primary min-h-[44px] inline-flex items-center">
            {copy.footer.aboutSummary}
          </summary>
          <ul className="mt-2 list-disc pl-5 space-y-1.5 text-[0.9rem] text-text-secondary">
            {copy.footer.aboutPoints.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
          <p className="mt-2 text-[0.86rem] text-text-secondary">
            {copy.footer.translationReviewNote}
          </p>
        </details>

        <p className="text-[0.88rem]">
          <a
            href={REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center font-semibold text-primary underline hover:text-primary-hover"
          >
            {copy.footer.sourceCodeLabel}
          </a>
        </p>
      </div>
    </footer>
  );
}
