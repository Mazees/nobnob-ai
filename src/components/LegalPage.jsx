"use client";

import Link from "next/link";
import LegalNavigation from "./LegalNavigation";
import LegalLanguageSwitcher, {
  useLegalLanguage,
} from "./LegalLanguageSwitcher";
import { englishLegal } from "@/content/legal/EnglishLegal";

export default function LegalPage({
  title: originalTitle,
  description: originalDescription,
  current,
  sections: originalSections,
}) {
  const language = useLegalLanguage();
  const { title, description, sections } =
    language === "en"
      ? englishLegal[current]
      : {
          title: originalTitle,
          description: originalDescription,
          sections: originalSections,
        };
  return (
    <div lang={language} className="min-h-dvh bg-background text-foreground">
      <LegalNavigation
        language={language}
        current={current}
        sections={sections.map(({ id, title }) => ({ id, title }))}
      />
      <main
        id="main-content"
        className="mx-auto max-w-4xl px-5 py-8 sm:px-8 sm:py-12"
      >
        <p className="text-sm font-medium text-primary">
          {language === "en"
            ? "NobNob service information"
            : "Informasi layanan NobNob"}
        </p>
        <h1 className="mt-3 font-primary text-3xl font-semibold tracking-tight sm:text-4xl">
          {title}
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-7 text-muted">
          {description}
        </p>
        <p className="mt-4 text-sm text-muted">
          {language === "en" ? "Last updated:" : "Terakhir diperbarui:"}{" "}
          <time dateTime="2026-11-22">22 November 2026</time>
        </p>
        <div className="mt-8 space-y-6">
          <article
            aria-label={title}
            className="min-w-0 rounded-card border border-border bg-surface p-5 sm:p-8"
          >
            <div className="space-y-9">
              {sections.map((section, index) => (
                <section
                  id={section.id}
                  key={section.id}
                  aria-labelledby={section.id + "-title"}
                  tabIndex={-1}
                  className="scroll-mt-36"
                >
                  <h2
                    id={section.id + "-title"}
                    className="text-lg font-semibold leading-7"
                  >
                    {index + 1}. {section.title}
                  </h2>
                  <div className="mt-3 space-y-3 text-sm leading-7 text-muted [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-4 [&_li]:pl-1 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5">
                    {section.content}
                  </div>
                </section>
              ))}
            </div>
          </article>
        </div>
      </main>
      <footer className="border-t border-border bg-surface">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-5 py-5 text-sm text-muted sm:px-8">
          <p>
            {language === "en"
              ? "Operated by Team NobNob."
              : "Dikelola oleh Tim NobNob."}
          </p>
          <Link
            href="/login"
            className="py-2 text-primary underline underline-offset-4"
          >
            {language === "en" ? "Back to sign in" : "Kembali ke halaman masuk"}
          </Link>
        </div>
      </footer>
      <LegalLanguageSwitcher language={language} />
    </div>
  );
}
