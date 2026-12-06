"use client";

import type { AnalyzeResponse } from "@/contracts/analyzeResponse";
import type { Copy } from "@/content/en";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";

export interface LinksCheckedProps {
  copy: Copy;
  linksChecked: AnalyzeResponse["linksChecked"];
}

export function LinksChecked({ copy, linksChecked }: LinksCheckedProps) {
  const hasGoogleAttribution = linksChecked.some((link) => link.googleDerived);

  return (
    <Card className="space-y-4">
      <div className="space-y-1">
        <h2 className="text-[1.2rem] font-bold text-text">{copy.linksChecked.heading}</h2>
        <p className="text-[0.9rem] text-text-secondary">{copy.linksChecked.subtitle}</p>
      </div>

      {linksChecked.length === 0 ? (
        <p className="text-[0.94rem] text-text-secondary">{copy.linksChecked.emptyNote}</p>
      ) : (
        <ul className="space-y-2.5 list-none p-0 m-0">
          {linksChecked.map((link, idx) => (
            <li
              key={`${link.display}-${idx}`}
              className="rounded-[var(--radius-control)] border border-border bg-bg p-3.5 space-y-2"
            >
              <code className="block font-mono text-[0.9rem] text-text break-all">
                {link.display}
              </code>
              <div className="flex flex-wrap items-center gap-2">
                {link.verdict === "listed" && (
                  <Badge tone="critical" solid>
                    {copy.linksChecked.listedBadge}
                  </Badge>
                )}
                {link.verdict === "not_listed" && (
                  <div className="space-y-1">
                    <Badge tone="neutral">{copy.linksChecked.notListedBadge}</Badge>
                    <p className="text-[0.86rem] text-text-secondary">
                      {copy.linksChecked.notListedCaveat}
                    </p>
                  </div>
                )}
                {link.verdict === "unknown" && (
                  <Badge tone="neutral">{copy.linksChecked.unknownBadge}</Badge>
                )}
                {link.threatTypes?.map((threat) => (
                  <Badge key={threat} tone="likely">
                    {threat}
                  </Badge>
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}

      {hasGoogleAttribution && (
        <p className="text-[0.86rem] font-semibold text-text-secondary">
          {copy.linksChecked.googleAttribution}
        </p>
      )}

      <p className="text-[0.86rem] text-text-secondary">{copy.linksChecked.disclaimer}</p>
    </Card>
  );
}
