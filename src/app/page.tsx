export default function HomePage() {
  return (
    <>
      <header className="border-b border-border bg-surface-muted">
        <div className="mx-auto flex w-full max-w-4xl items-center justify-between px-4 py-4 sm:px-6">
          <span className="text-base font-semibold tracking-tight text-text">
            AI Scam Shield
          </span>
        </div>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center px-4 py-12 sm:px-6"
      >
        <section className="rounded-xl border border-border bg-surface-muted p-6 sm:p-8">
          <h1 className="text-3xl font-bold tracking-tight text-text sm:text-4xl">
            AI Scam Shield
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-text sm:text-lg">
            Paste a suspicious message, link, or email to receive a plain-language risk verdict, an
            explanation of warning signs, and practical next steps tailored for India.
          </p>
        </section>
      </main>

      <footer className="border-t border-border bg-surface-muted">
        <div className="mx-auto w-full max-w-4xl px-4 py-4 sm:px-6">
          <p className="text-sm text-text-muted">
            This is guidance, not a guarantee. Not for commercial use.
          </p>
        </div>
      </footer>
    </>
  );
}
