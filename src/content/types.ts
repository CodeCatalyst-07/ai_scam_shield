import type { RuleId } from "@/core/ruleIds";
import type { StepId } from "@/core/advice/steps";
import type {
  DeterministicMissingInfoId,
  InputKind,
  RiskLevel,
  ScamType,
  SignalFamily,
  UserAction,
  WhatWouldChangeId,
} from "@/core/types";

export const UI_LANGUAGES = ["en", "hi", "mr"] as const;
export type UiLanguage = (typeof UI_LANGUAGES)[number];
export type ViewMode = "standard" | "simple";
export type KindChoice = "auto" | InputKind;

export interface ExamplePrompt {
  readonly id: string;
  readonly label: string;
  readonly kind: InputKind;
  readonly senderHint?: string;
  readonly text: string;
}

export interface Copy {
  readonly header: {
    readonly wordmark: string;
    readonly tagline: string;
    readonly howItWorksLink: string;
    readonly privacyLink: string;
    readonly languageLabel: string;
    readonly simpleViewLabel: string;
    readonly languageNames: Readonly<Record<UiLanguage, string>>;
  };
  readonly hero: {
    readonly heading: string;
    readonly lead: string;
  };
  readonly form: {
    readonly textLabel: string;
    readonly textHint: string;
    readonly textPlaceholder: string;
    readonly clearButton: string;
    readonly counterFormat: string;
    readonly nearLimitNote: string;
    readonly overLimitError: string;
    readonly emptyError: string;
    readonly kindLabel: string;
    readonly detectedLabel: string;
    readonly kindOptions: readonly { readonly value: KindChoice; readonly label: string }[];
    readonly senderLabel: string;
    readonly senderPlaceholder: string;
    readonly senderHint: string;
    readonly submitButton: string;
    readonly submittingButton: string;
  };
  readonly examples: {
    readonly heading: string;
    readonly intro: string;
    readonly items: readonly ExamplePrompt[];
  };
  readonly howItWorks: {
    readonly heading: string;
    readonly steps: readonly {
      readonly title: string;
      readonly body: string;
    }[];
  };
  readonly loading: {
    readonly heading: string;
    readonly body: string;
    readonly cancelButton: string;
  };
  readonly verdict: {
    readonly regionLabel: string;
    readonly criticalPill: string;
    readonly levelTitles: Readonly<Record<RiskLevel, string>>;
    readonly levelSubtitles: Readonly<Record<RiskLevel, string>>;
    readonly confidenceLabel: string;
    readonly confidenceNames: Readonly<Record<"low" | "medium" | "high", string>>;
    readonly scamTypeLabels: Readonly<Record<ScamType, string>>;
    readonly familyNames: Readonly<Record<SignalFamily, string>>;
    readonly categoryPrefix: string;
    readonly degradedBannerTitle: string;
    readonly degradedMessages: {
      readonly model_unavailable: string;
      readonly reputation_unavailable: string;
      readonly translation_unavailable: string;
    };
    readonly readAloudButton: string;
    readonly stopAloudButton: string;
  };
  readonly actions: {
    readonly heading: string;
    readonly headlineByLevel: Readonly<Record<RiskLevel, string>>;
    readonly headlineSimpleByLevel: Readonly<Record<RiskLevel, string>>;
    readonly startHereBadge: string;
    readonly simpleFirstBadge: string;
    readonly situationLegend: string;
    readonly situationOptions: readonly { readonly value: UserAction; readonly label: string }[];
    readonly liveUpdatedAnnouncement: string;
    readonly reassuranceByAction: Readonly<Partial<Record<UserAction, string>>>;
    readonly callLabelPrefix: string;
    readonly openLabelPrefix: string;
    readonly officialWarningNote: string;
  };
  readonly yourMessage: {
    readonly heading: string;
    readonly simpleToggleSummary: string;
    readonly legend: string;
    readonly noHighlightsNote: string;
    readonly flagPrefix: string;
    readonly editAgainButton: string;
    readonly checkAnotherButton: string;
  };
  readonly why: {
    readonly heading: string;
    readonly aiHeading: string;
    readonly machineTranslatedBadge: string;
    readonly showOriginalEnglishLabel: string;
    readonly translatingNotice: string;
    readonly translationErrorNotice: string;
    readonly aiUnavailableNote: string;
    readonly noFindingsNote: string;
    readonly showAllLabel: string;
    readonly hideAllLabel: string;
    readonly quotedLabel: string;
    readonly showQuotesLabel: string;
    readonly calmingHeading: string;
    readonly whatWouldChangeHeading: string;
    readonly missingInfoHeading: string;
  };
  readonly tacticMeter: {
    readonly heading: string;
    readonly intro: string;
    readonly labels: {
      readonly urgency: string;
      readonly fear: string;
      readonly authority: string;
      readonly reward: string;
      readonly secrecy: string;
      readonly payment: string;
    };
    readonly descriptions: {
      readonly urgency: string;
      readonly fear: string;
      readonly authority: string;
      readonly reward: string;
      readonly secrecy: string;
      readonly payment: string;
    };
    readonly levels: {
      readonly none: string;
      readonly some: string;
      readonly strong: string;
    };
  };
  readonly linksChecked: {
    readonly heading: string;
    readonly simpleToggleSummary: string;
    readonly subtitle: string;
    readonly emptyNote: string;
    readonly googleAttribution: string;
    readonly listedBadge: string;
    readonly notListedBadge: string;
    readonly notListedCaveat: string;
    readonly unknownBadge: string;
    readonly disclaimer: string;
  };
  readonly shareReport: {
    readonly heading: string;
    readonly intro: string;
    readonly englishSummaryNote: string;
    readonly copySummaryButton: string;
    readonly copyFamilyButton: string;
    readonly copiedSummaryConfirmation: string;
    readonly copiedFamilyConfirmation: string;
    readonly fallbackIntro: string;
    readonly fallbackLabel: string;
    readonly hideFallbackButton: string;
  };
  readonly errorState: {
    readonly heading: string;
    readonly retryButton: string;
    readonly editButton: string;
    readonly messages: {
      readonly validation: string;
      readonly tooLong: string;
      readonly rateLimit: string;
      readonly forbidden: string;
      readonly server: string;
      readonly network: string;
      readonly aborted: string;
    };
  };
  readonly footer: {
    readonly guidanceLine: string;
    readonly privacyLine: string;
    readonly devicePrefsNote: string;
    readonly aboutSummary: string;
    readonly aboutPoints: readonly string[];
    readonly sourceCodeLabel: string;
    readonly translationReviewNote: string;
  };
}

export interface StepCopy {
  readonly standard: string;
  readonly simple: string;
}

export type LocalizedSteps = Readonly<Record<StepId, StepCopy>>;

export interface FindingCopy {
  readonly label: string;
  readonly why: string;
}

export type LocalizedFindings = Readonly<Record<RuleId, FindingCopy>>;

export interface LocalizedNotes {
  readonly whatWouldChangeThis: Readonly<Record<WhatWouldChangeId, string>>;
  readonly missingInfo: Readonly<Record<DeterministicMissingInfoId, string>>;
  readonly channelNames: {
    readonly helpline_1930: string;
    readonly cybercrime_portal: string;
    readonly chakshu: string;
    readonly bank_helpline: string;
    readonly google_report_phishing: string;
  };
  readonly familyShare: {
    readonly introHigh: string;
    readonly introLow: string;
    readonly guidanceLine: string;
    readonly scamTypeHintPrefix: string;
    readonly helplineLine: string;
  };
}

export interface ResultsLocalePack {
  readonly steps: LocalizedSteps;
  readonly findings: LocalizedFindings;
  readonly notes: LocalizedNotes;
}

export interface LocaleBundle {
  readonly copy: Copy;
  readonly results: ResultsLocalePack;
}
