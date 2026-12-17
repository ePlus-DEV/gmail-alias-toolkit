import { useEffect, useState } from "react";
import Button from "./Button";
import Input from "./Input";
import { Checkbox } from "src/components/motion/checkbox";
import { Tooltip } from "src/components/motion/tooltip";
import { Copy, Dices, Info, Send, Zap } from "lucide-react";
import { getDotVariationCandidates, isGmailDomain } from "../utils";
import { t } from "../../../lib/i18n";

interface GmailTricksProps {
  baseEmail: string;
  onCopy: (email: string) => void;
  canFillActiveTab?: boolean;
  onFillAlias?: (email: string) => Promise<boolean>;
}

/** Panel that generates Gmail trick variations (dots, plus tags, googlemail, combos) for the base email. */
export default function GmailTricks({
  baseEmail,
  onCopy,
  canFillActiveTab,
  onFillAlias,
}: GmailTricksProps) {
  const [selectedTrick, setSelectedTrick] = useState<
    "dot" | "googlemail" | "nodots" | "combo" | "plus" | "dotplus"
  >("dot");
  const [tricksCount, setTricksCount] = useState(10);
  const [countDraft, setCountDraft] = useState("10");
  const [generatedTricks, setGeneratedTricks] = useState<string[]>([]);
  const [randomizeDots, setRandomizeDots] = useState(false);

  useEffect(() => {
    setCountDraft(String(tricksCount));
  }, [tricksCount]);

  /** Combines dot variations with common plus tags, capped at `count` results. */
  const generateCombinations = (count = 10): string[] => {
    if (!baseEmail.includes("@") || !isGmailDomain(baseEmail)) return [];

    const [username, domain] = baseEmail.split("@");
    const combinations: string[] = [];
    const dotVariations = getDotVariationCandidates(
      username,
      count,
      randomizeDots,
    );

    const commonTags = [
      "newsletter",
      "shop",
      "spam",
      "work",
      "personal",
      "test",
      "promo",
      "social",
      "finance",
      "travel",
    ];
    dotVariations.forEach((dotUser) => {
      commonTags.forEach((tag) => {
        combinations.push(`${dotUser}+${tag}@${domain}`);
      });
    });

    return [...new Set(combinations)].slice(0, count);
  };

  /** Generates plus-tag aliases from a list of common tags, capped at `count` results. */
  const generatePlusVariations = (count = 10): string[] => {
    if (!baseEmail.includes("@")) return [];

    const [username, domain] = baseEmail.split("@");
    const tags = [
      "newsletter",
      "shop",
      "spam",
      "work",
      "personal",
      "test",
      "promo",
      "social",
      "finance",
      "travel",
      "amazon",
      "ebay",
      "facebook",
      "twitter",
      "linkedin",
      "github",
      "google",
      "microsoft",
      "apple",
      "samsung",
      "newsletter1",
      "newsletter2",
      "deals",
      "offers",
      "alerts",
      "updates",
      "notifications",
      "receipts",
      "invoices",
      "subscriptions",
    ];

    return tags.slice(0, count).map((tag) => `${username}+${tag}@${domain}`);
  };

  /** Combines dot variations with plus tags, capped at `count` results. */
  const generateDotPlusVariations = (count = 10): string[] => {
    if (!baseEmail.includes("@")) return [];

    const [username, domain] = baseEmail.split("@");
    const dotVars = getDotVariationCandidates(
      username,
      Math.ceil(count / 3),
      randomizeDots,
    );
    const tags = [
      "shop",
      "work",
      "test",
      "spam",
      "newsletter",
      "promo",
      "social",
      "finance",
    ];
    const results: string[] = [];

    dotVars.forEach((dotUser) => {
      tags.forEach((tag) => {
        results.push(`${dotUser}+${tag}@${domain}`);
      });
    });

    return [...new Set(results)].slice(0, count);
  };

  /** Generates variations for the currently selected trick and copies the first result. */
  const generateTricksVariations = () => {
    if (!baseEmail.includes("@")) return;

    const safeCount = Math.min(100, Math.max(1, tricksCount));
    const [username, domain] = baseEmail.split("@");
    const isGmail = isGmailDomain(baseEmail);
    let results: string[] = [];

    switch (selectedTrick) {
      case "dot":
        results = getDotVariationCandidates(
          username,
          safeCount,
          randomizeDots,
        ).map((u) => `${u}@${domain}`);
        break;
      case "googlemail": {
        const altDomain = isGmail
          ? domain.toLowerCase() === "gmail.com"
            ? "googlemail.com"
            : "gmail.com"
          : domain;
        results = getDotVariationCandidates(
          username,
          safeCount,
          randomizeDots,
        ).map((u) => `${u}@${altDomain}`);
        break;
      }
      case "nodots": {
        const noDots = username.replace(/\./g, "");
        const noDotResults = [`${noDots}@${domain}`];
        if (isGmail) {
          noDotResults.push(
            `${noDots}@${domain.toLowerCase() === "gmail.com" ? "googlemail.com" : "gmail.com"}`,
          );
        }
        const tags = [
          "work",
          "shop",
          "test",
          "spam",
          "newsletter",
          "promo",
          "social",
          "finance",
        ];
        tags.forEach((tag) => {
          noDotResults.push(`${noDots}+${tag}@${domain}`);
        });
        results = [...new Set(noDotResults)].slice(0, safeCount);
        break;
      }
      case "plus":
        results = generatePlusVariations(safeCount);
        break;
      case "dotplus":
        results = generateDotPlusVariations(safeCount);
        break;
      case "combo":
        results = generateCombinations(safeCount);
        break;
      default:
        break;
    }

    const uniqueResults = [...new Set(results)];
    setGeneratedTricks(uniqueResults);
    if (uniqueResults.length > 0) {
      onCopy(uniqueResults[0]);
    }
  };

  /** Builds the visual state classes for each Gmail trick selector. */
  const trickButtonClass = (active: boolean) =>
    `h-10 min-w-0 rounded-xl border px-2 text-xs font-medium transition-colors ${
      active
        ? "border-primary/35 bg-primary/10 text-foreground"
        : "border-border bg-background text-muted-foreground hover:bg-muted/70 hover:text-foreground"
    }`;

  // skipcq: JS-0415
  return (
    // skipcq: JS-0415
    <div>
      {/* Trick Type Selector */}
      <div className="grid grid-cols-3 gap-2 mb-3">
        <Button
          onClick={() => setSelectedTrick("dot")}
          variant="outline"
          className={trickButtonClass(selectedTrick === "dot")}
        >
          {t("dotTrick")}
        </Button>
        <Button
          onClick={() => setSelectedTrick("plus")}
          variant="outline"
          className={trickButtonClass(selectedTrick === "plus")}
        >
          {t("plusTags")}
        </Button>
        <Button
          onClick={() => setSelectedTrick("googlemail")}
          variant="outline"
          className={trickButtonClass(selectedTrick === "googlemail")}
        >
          {t("googlemail")}
        </Button>
        <Button
          onClick={() => setSelectedTrick("nodots")}
          variant="outline"
          className={trickButtonClass(selectedTrick === "nodots")}
        >
          {t("removeDots")}
        </Button>
        <Button
          onClick={() => setSelectedTrick("dotplus")}
          variant="outline"
          className={trickButtonClass(selectedTrick === "dotplus")}
        >
          {t("dotPlus")}
        </Button>
        <Button
          onClick={() => setSelectedTrick("combo")}
          variant="outline"
          className={trickButtonClass(selectedTrick === "combo")}
        >
          {t("allCombos")}
        </Button>
      </div>

      {/* Options */}
      <div className="mb-3 space-y-2">
        <div className="flex items-center gap-3">
          <label className="text-sm font-medium text-foreground">
            {t("numberOfVariations")}
          </label>
          <Input
            type="number"
            min="1"
            max="100"
            value={countDraft}
            onChange={(value) => {
              setCountDraft(value);
              const parsed = Number.parseInt(value, 10);
              if (Number.isFinite(parsed) && parsed >= 1) {
                setTricksCount(Math.min(100, parsed));
              }
            }}
            onBlur={() => {
              const parsed = Number.parseInt(countDraft, 10);
              const clamped = Number.isFinite(parsed)
                ? Math.min(100, Math.max(1, parsed))
                : 10;
              setTricksCount(clamped);
              setCountDraft(String(clamped));
            }}
            className="w-20"
          />
        </div>

        {/* Random Dots Toggle - only show for dot-related tricks */}
        {(selectedTrick === "dot" ||
          selectedTrick === "googlemail" ||
          selectedTrick === "dotplus" ||
          selectedTrick === "combo") && (
          <div className="flex items-center gap-2 rounded-xl border border-border bg-background p-2.5">
            <Checkbox
              id="randomizeDots"
              checked={randomizeDots}
              onCheckedChange={setRandomizeDots}
            />
            <label
              htmlFor="randomizeDots"
              className="flex cursor-pointer items-center gap-1.5 text-sm font-medium text-foreground"
            >
              <Dices className="h-3.5 w-3.5 text-muted-foreground" />
              {t("randomizeDotPositions")}
            </label>
            <span className="ml-auto rounded-full border border-border bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
              {randomizeDots ? t("random") : t("sequential")}
            </span>
          </div>
        )}
      </div>

      {/* Generate Button */}
      <Button
        onClick={generateTricksVariations}
        ripple
        className="mb-3 h-10 w-full rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-ring"
      >
        <div className="flex items-center justify-center gap-2">
          <Zap className="h-4 w-4" />
          {t("generateTricks")}
        </div>
      </Button>

      {/* Generated Tricks List */}
      {generatedTricks.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-border bg-background">
          <div className="bg-muted/40 px-3 py-2 border-b border-border">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-foreground">
                {t("generatedVariations")}
              </span>
              <span className="text-xs text-muted-foreground">
                {t("totalCount", String(generatedTricks.length))}
              </span>
            </div>
          </div>
          <div className="max-h-64 overflow-y-auto">
            {generatedTricks.map((email) => (
              <div
                key={email}
                className="flex items-center gap-1 px-3 py-2 border-b border-border dark:border-border last:border-b-0 hover:bg-muted/40 dark:hover:bg-muted/50 transition-colors"
              >
                <div className="flex-1 font-mono text-xs text-foreground truncate">
                  {email}
                </div>
                {canFillActiveTab && onFillAlias && (
                  <Tooltip content={t("fillOnPage")}>
                    <Button
                      onClick={() => onFillAlias(email)}
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 flex-shrink-0 rounded-lg p-0 text-muted-foreground transition-colors hover:bg-muted hover:text-primary"
                      aria-label={t("fillOnPage")}
                    >
                      <Send className="h-3.5 w-3.5" />
                    </Button>
                  </Tooltip>
                )}
                <Tooltip content={t("copy")}>
                  <Button
                    onClick={() => onCopy(email)}
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 flex-shrink-0 rounded-lg p-0 text-muted-foreground transition-colors hover:bg-muted hover:text-primary"
                    aria-label={t("copy")}
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </Button>
                </Tooltip>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Info */}
      <div className="mt-3 rounded-xl border border-border bg-muted/55 p-2.5">
        <div className="flex gap-2">
          <Info className="mt-0.5 h-4 w-4 flex-shrink-0 text-primary" />
          <p className="text-[10px] leading-4 text-muted-foreground">
            <strong className="text-foreground">
              {t("gmailTrickInfoLabel")}
            </strong>{" "}
            {t("gmailTrickInfo")}
          </p>
        </div>
      </div>
    </div>
  );
}
