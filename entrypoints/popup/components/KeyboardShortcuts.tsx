import { useState } from "react";
import Button from "./Button";
import { t } from "../../../lib/i18n";

/** Button that opens a modal listing available keyboard shortcuts. */
export default function KeyboardShortcuts() {
  const [isOpen, setIsOpen] = useState(false);

  const shortcuts = [
    {
      key: "Alt + Shift + G",
      description: t("shortcutCommandGenerateFill"),
      context: t("shortcutContextWebpage"),
    },
    {
      key: "Enter",
      description: t("shortcutGenerateCustomTag"),
      context: t("shortcutContextCustomTag"),
    },
    {
      key: "Ctrl/Cmd + K",
      description: t("shortcutOpenSettings"),
      context: t("shortcutContextAnywhere"),
    },
    {
      key: "Esc",
      description: t("shortcutCloseModal"),
      context: t("shortcutContextModal"),
    },
  ];

  return (
    <>
      <Button
        onClick={() => setIsOpen(true)}
        variant="ghost"
        size="sm"
        className="w-full justify-center gap-1.5 rounded-xl text-xs text-muted-foreground hover:text-foreground"
      >
        <svg
          className="w-3.5 h-3.5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4"
          />
        </svg>
        {t("keyboardShortcuts")}
      </Button>

      {isOpen && (
        // skipcq: JS-0415
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4"
          onClick={() => setIsOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-border bg-card shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-border p-4">
              <h3 className="text-sm font-semibold text-foreground">
                {t("keyboardShortcuts")}
              </h3>
              <Button
                onClick={() => setIsOpen(false)}
                variant="ghost"
                size="icon"
                className="text-muted-foreground hover:text-foreground"
                aria-label={t("close")}
              >
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </Button>
            </div>
            <div className="space-y-3 p-4">
              {shortcuts.map((shortcut) => (
                <div
                  key={shortcut.key}
                  className="flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-foreground">
                      {shortcut.description}
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      {shortcut.context}
                    </div>
                  </div>
                  <kbd className="shrink-0 rounded border border-border bg-muted px-2 py-1 font-mono text-[11px] font-semibold text-foreground">
                    {shortcut.key}
                  </kbd>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
