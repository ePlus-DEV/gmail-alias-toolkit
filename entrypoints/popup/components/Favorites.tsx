import { useState, useEffect } from "react";
import Button from "./Button";
import { Tooltip } from "src/components/motion/tooltip";
import { getAccountStorageKey } from "../utils";
import { t } from "../../../lib/i18n";

interface Favorite {
  id: string;
  email: string;
  addedAt: number;
}

interface FavoritesProps {
  baseEmail: string;
  onCopy: (email: string) => void;
}

/** Lists the favorited aliases for the given base email with copy and remove actions. */
export default function Favorites({ baseEmail, onCopy }: FavoritesProps) {
  const [favorites, setFavorites] = useState<Favorite[]>([]);

  /** Loads favorites for the current account from extension storage. */
  const loadFavorites = async () => {
    const favoritesKey = getAccountStorageKey(baseEmail, "favorites");
    const result = await browser.storage.local.get(favoritesKey);
    if (result[favoritesKey] && Array.isArray(result[favoritesKey])) {
      setFavorites(result[favoritesKey] as Favorite[]);
    } else {
      setFavorites([]);
    }
  };

  useEffect(() => {
    loadFavorites();
  }, [baseEmail]);

  useEffect(() => {
    /** Reloads favorites when favorites or configured accounts change in storage. */
    const handleStorageChange = (
      changes: Record<string, { newValue?: unknown; oldValue?: unknown }>,
    ) => {
      const changedKeys = Object.keys(changes);
      const relevantChange = changedKeys.some((key) =>
        key.startsWith("favorites_"),
      );
      if (relevantChange || changes.email_accounts) {
        loadFavorites();
      }
    };

    browser.storage.onChanged.addListener(handleStorageChange);
    return () => browser.storage.onChanged.removeListener(handleStorageChange);
  }, [baseEmail]);

  /** Removes an alias from favorites and persists the updated list. */
  const removeFavorite = async (email: string) => {
    const favoritesKey = getAccountStorageKey(baseEmail, "favorites");
    const updated = favorites.filter((f) => f.email !== email);
    setFavorites(updated);
    await browser.storage.local.set({ [favoritesKey]: updated });
  };

  if (favorites.length === 0) {
    return (
      <div className="bg-card rounded-lg shadow-sm border border-border p-4">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-sm font-semibold text-foreground">
            {t("favorites")}
          </h2>
        </div>
        <div className="text-center py-4">
          <svg
            className="mx-auto h-8 w-8 text-muted-foreground"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"
            />
          </svg>
          <p className="text-xs text-muted-foreground mt-2">
            {t("noFavoritesYet")}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            {t("clickStarHint")}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-card rounded-lg shadow-sm border border-border p-4">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-semibold text-foreground">
          {t("favorites")}
        </h2>
        <span className="text-xs text-muted-foreground">
          {t("favoritesSaved", String(favorites.length))}
        </span>
      </div>

      <div className="space-y-2">
        {favorites.map((favorite) => {
          const tagMatch = favorite.email.match(/\+([^@]+)@/);
          const tag = tagMatch ? tagMatch[1] : "no-tag";

          return (
            <div
              key={favorite.id}
              className="group flex items-center gap-2 rounded-md border border-accent/20 bg-accent/10 p-2.5 transition-all hover:shadow-sm"
            >
              <Button
                onClick={() => onCopy(favorite.email)}
                variant="ghost"
                className="flex-1 text-left min-w-0"
              >
                <div className="flex items-center gap-2 mb-0.5">
                  <span className="rounded bg-accent/15 px-2 py-0.5 text-xs font-medium text-accent">
                    {tag}
                  </span>
                </div>
                <div className="truncate font-mono text-xs text-foreground">
                  {favorite.email}
                </div>
              </Button>

              <Tooltip content={t("removeFromFavorites")} side="left">
                <Button
                  onClick={() => removeFavorite(favorite.email)}
                  variant="ghost"
                  size="icon"
                  className="p-1.5 text-accent opacity-0 transition-colors hover:bg-destructive/10 hover:text-destructive group-hover:opacity-100"
                  aria-label={t("removeFromFavorites")}
                >
                  <svg
                    className="w-4 h-4"
                    fill="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
                  </svg>
                </Button>
              </Tooltip>
            </div>
          );
        })}
      </div>
    </div>
  );
}
