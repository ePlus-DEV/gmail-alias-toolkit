/** Recent aliases list with search, filter, pagination, notes, and bulk selection. */
import { useMemo, useState } from "react";
import Button from "./Button";
import Input from "./Input";
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Filter,
  QrCode,
  Send,
  Star,
  StickyNote,
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "src/components/motion/select";
import { Checkbox } from "src/components/motion/checkbox";
import { Tooltip } from "src/components/motion/tooltip";
import { Table, type TableColumn } from "src/components/motion/table";
import { AnimatedBadge } from "src/components/motion/animated-badge";
import { t } from "../../../lib/i18n";
import {
  getAliasTags,
  paginateItems,
  type AliasStatus,
  type StoredAliasEntry,
} from "../utils";

type Alias = StoredAliasEntry;

/** Shortens long email aliases while keeping the domain readable. */
function shortenEmail(email: string) {
  const [local, domain] = email.split("@");
  if (!local || !domain || email.length <= 30) return email;
  const visibleLocal =
    local.length > 20 ? `${local.slice(0, 14)}...${local.slice(-4)}` : local;
  return `${visibleLocal}@${domain}`;
}

interface HistorySectionProps {
  recentAliases: Alias[];
  favorites: string[];
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  filterTag: string;
  setFilterTag: (tag: string) => void;
  filterStatus?: "all" | AliasStatus;
  setFilterStatus?: (status: "all" | AliasStatus) => void;
  sortBy: "recent" | "alphabetical";
  setSortBy: (sort: "recent" | "alphabetical") => void;
  viewMode: "all" | "favorites";
  setViewMode: (mode: "all" | "favorites") => void;
  currentPage: number;
  setCurrentPage: (page: number) => void;
  itemsPerPage: number;
  setItemsPerPage: (count: number) => void;
  isSelectMode: boolean;
  setIsSelectMode: (on: boolean) => void;
  selectedAliases: Set<string>;
  setSelectedAliases: (set: Set<string>) => void;
  filteredAliases: Alias[];
  availableTags?: string[];
  canFillActiveTab?: boolean;
  exportAliases: (format: "csv" | "json") => void;
  deleteSelected: () => void;
  toggleSelectAlias: (email: string) => void;
  toggleFavorite: (email: string) => void;
  copyToClipboard: (email: string) => Promise<void>;
  onFillAlias?: (email: string, website?: string) => Promise<boolean>;
  onUpdateNote?: (email: string, note: string) => Promise<void>;
  onUpdateStatus?: (email: string, status: AliasStatus) => Promise<void>;
  onCopyGmailFilter?: (email: string) => Promise<void>;
  setQrAlias: (email: string | null) => void;
}

/** Inline editor for managing an alias note and lifecycle status (`active`, `archived`, `burned`). */
function AliasManageDrawer({
  editingAlias,
  noteDraft,
  statusDraft,
  onNoteChange,
  onStatusChange,
  onSave,
  onCancel,
}: {
  editingAlias: string;
  noteDraft: string;
  statusDraft: AliasStatus;
  onNoteChange: (value: string) => void;
  onStatusChange: (status: AliasStatus) => void;
  onSave: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="mb-2.5 space-y-2 rounded-xl border border-border bg-muted/45 p-2.5">
      <span className="block truncate font-mono text-[11px] font-semibold text-foreground">
        {t("noteForAlias", shortenEmail(editingAlias))}
      </span>
      <Input
        type="text"
        value={noteDraft}
        onChange={onNoteChange}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            onSave();
          }
          if (e.key === "Escape") onCancel();
        }}
        placeholder={t("aliasNotePlaceholder")}
        className="w-full"
      />
      <div className="grid grid-cols-3 gap-1 rounded-lg bg-background p-0.5 border border-border/60">
        {(
          [
            { value: "active", label: t("statusActive") },
            { value: "archived", label: t("statusArchived") },
            { value: "burned", label: t("statusBurned") },
          ] as const
        ).map((opt) => (
          <button
            key={opt.value}
            type="button"
            onClick={() => onStatusChange(opt.value)}
            className={`rounded-md px-2 py-1 text-[10px] font-medium transition-colors ${
              statusDraft === opt.value
                ? opt.value === "burned"
                  ? "bg-destructive/15 text-destructive"
                  : "bg-primary/15 text-primary"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>
      <div className="flex justify-end gap-1.5">
        <Button
          variant="ghost"
          size="sm"
          onClick={onCancel}
          className="h-7 rounded-lg px-2.5 text-xs"
        >
          {t("cancel")}
        </Button>
        <Button
          size="sm"
          onClick={onSave}
          className="h-7 rounded-lg px-3 text-xs"
        >
          {t("saveNote")}
        </Button>
      </div>
    </div>
  );
}

/** Header row displaying recent/favorites title badge and export/selection toolbar buttons. */
function HistoryHeaderBar({
  viewMode,
  recentCount,
  favoritesCount,
  isSelectMode,
  onExport,
  onToggleSelectMode,
}: {
  viewMode: "all" | "favorites";
  recentCount: number;
  favoritesCount: number;
  isSelectMode: boolean;
  onExport: (format: "csv" | "json") => void;
  onToggleSelectMode: () => void;
}) {
  const isAllView = viewMode === "all";
  const badgeCount = isAllView ? recentCount : favoritesCount;

  return (
    <div className="mb-2.5 flex items-center justify-between gap-2">
      <div className="min-w-0">
        <h2 className="truncate text-sm font-semibold text-foreground">
          {isAllView ? t("recentAliases") : t("favorites")}
        </h2>
        <div className="mt-1">
          <AnimatedBadge
            status={isAllView ? "neutral" : "warning"}
            size="sm"
            showIcon={false}
            contentKey={`${viewMode}-${badgeCount}`}
            className="h-5 px-1.5 text-[10px]"
          >
            {isAllView
              ? t("totalCount", String(recentCount))
              : t("starredCount", String(favoritesCount))}
          </AnimatedBadge>
        </div>
      </div>
      {recentCount > 0 && (
        <div className="flex shrink-0 items-center gap-1 rounded-xl border border-border bg-background p-1 shadow-sm">
          <Tooltip content={t("exportAsCsv")}>
            <Button
              onClick={() => onExport("csv")}
              variant="ghost"
              size="sm"
              className="h-7 rounded-lg px-2 text-[11px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
              aria-label={t("exportAsCsv")}
            >
              CSV
            </Button>
          </Tooltip>
          <Tooltip content={t("exportAsJson")}>
            <Button
              onClick={() => onExport("json")}
              variant="ghost"
              size="sm"
              className="h-7 rounded-lg px-2 text-[11px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
              aria-label={t("exportAsJson")}
            >
              JSON
            </Button>
          </Tooltip>
          {isAllView && (
            <Tooltip content={t("selectAliases")}>
              <Button
                onClick={onToggleSelectMode}
                variant={isSelectMode ? "primary" : "ghost"}
                size="sm"
                className={`h-7 rounded-lg px-2 text-[11px] transition-colors ${
                  isSelectMode
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
                aria-label={t("selectAliases")}
              >
                {t("select")}
              </Button>
            </Tooltip>
          )}
        </div>
      )}
    </div>
  );
}

/** Bulk selection action bar allowing Select All and batch deletion. */
function HistoryBulkActionBar({
  allSelectedInView,
  filteredCount,
  selectedCount,
  onToggleSelectAll,
  onDeleteSelected,
}: {
  allSelectedInView: boolean;
  filteredCount: number;
  selectedCount: number;
  onToggleSelectAll: () => void;
  onDeleteSelected: () => void;
}) {
  return (
    <div className="mb-3 flex items-center gap-2 rounded-lg bg-primary/10 p-2">
      <Button
        onClick={onToggleSelectAll}
        disabled={filteredCount === 0}
        variant="ghost"
        size="sm"
        className="text-xs font-medium text-primary hover:text-foreground"
      >
        {allSelectedInView ? t("deselectAll") : t("selectAll")}
      </Button>
      <span className="flex-1 text-xs text-muted-foreground">
        {t("selectedCount", String(selectedCount))}
      </span>
      <Button
        onClick={onDeleteSelected}
        disabled={selectedCount === 0}
        variant="danger"
        size="sm"
        className="rounded bg-destructive px-2 py-1 text-xs text-destructive-foreground transition-colors hover:bg-destructive/90 disabled:cursor-not-allowed disabled:opacity-40"
      >
        {t("deleteCount", selectedCount > 0 ? String(selectedCount) : "")}
      </Button>
    </div>
  );
}

/** Small close icon for clearing the search input. */
function ClearSearchIcon() {
  return (
    <svg
      className="h-4 w-4"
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
  );
}

/** Search text field with clear button for filtering alias history. */
function HistorySearchInput({
  searchQuery,
  setSearchQuery,
}: {
  searchQuery: string;
  setSearchQuery: (q: string) => void;
}) {
  return (
    <div className="relative">
      <Input
        type="text"
        value={searchQuery}
        onChange={setSearchQuery}
        placeholder={t("searchAliases")}
        className="w-full"
      />
      {searchQuery && (
        <Button
          onClick={() => setSearchQuery("")}
          variant="ghost"
          size="icon"
          className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-muted-foreground dark:hover:text-muted-foreground"
          aria-label={t("close")}
        >
          <ClearSearchIcon />
        </Button>
      )}
    </div>
  );
}

/** Dropdown filter selects for tag, lifecycle status, and sort order. */
function HistoryDropdownFilters({
  filterTag,
  setFilterTag,
  filterStatus,
  setFilterStatus,
  sortBy,
  setSortBy,
  tagsList,
}: {
  filterTag: string;
  setFilterTag: (tag: string) => void;
  filterStatus: "all" | AliasStatus;
  setFilterStatus?: (status: "all" | AliasStatus) => void;
  sortBy: "recent" | "alphabetical";
  setSortBy: (sort: "recent" | "alphabetical") => void;
  tagsList: string[];
}) {
  return (
    <div
      className={`grid gap-2 ${setFilterStatus ? "grid-cols-3" : "grid-cols-2"}`}
    >
      <Select value={filterTag} onValueChange={setFilterTag} className="flex-1">
        <SelectTrigger className="min-h-9 rounded-xl bg-background py-1.5 text-xs shadow-sm">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">{t("allTags")}</SelectItem>
          {tagsList.map((tag) => (
            <SelectItem key={tag} value={tag}>
              {tag}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {setFilterStatus && (
        <Select
          value={filterStatus}
          onValueChange={(value) =>
            setFilterStatus(value as "all" | AliasStatus)
          }
          className="flex-1"
        >
          <SelectTrigger className="min-h-9 rounded-xl bg-background py-1.5 text-xs shadow-sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("allStatuses")}</SelectItem>
            <SelectItem value="active">{t("statusActive")}</SelectItem>
            <SelectItem value="archived">{t("statusArchived")}</SelectItem>
            <SelectItem value="burned">{t("statusBurned")}</SelectItem>
          </SelectContent>
        </Select>
      )}

      <Select
        value={sortBy}
        onValueChange={(value) => setSortBy(value as "recent" | "alphabetical")}
        className="flex-1"
      >
        <SelectTrigger className="min-h-9 rounded-xl bg-background py-1.5 text-xs shadow-sm">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="recent">{t("mostRecent")}</SelectItem>
          <SelectItem value="alphabetical">{t("az")}</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}

/** Search bar and dropdown filters (tag, lifecycle status, sort order) for history. */
function HistoryFilterBar({
  searchQuery,
  setSearchQuery,
  filterTag,
  setFilterTag,
  filterStatus,
  setFilterStatus,
  sortBy,
  setSortBy,
  tagsList,
}: {
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  filterTag: string;
  setFilterTag: (tag: string) => void;
  filterStatus: "all" | AliasStatus;
  setFilterStatus?: (status: "all" | AliasStatus) => void;
  sortBy: "recent" | "alphabetical";
  setSortBy: (sort: "recent" | "alphabetical") => void;
  tagsList: string[];
}) {
  return (
    <div className="mb-3 space-y-2">
      <HistorySearchInput
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
      />
      <HistoryDropdownFilters
        filterTag={filterTag}
        setFilterTag={setFilterTag}
        filterStatus={filterStatus}
        setFilterStatus={setFilterStatus}
        sortBy={sortBy}
        setSortBy={setSortBy}
        tagsList={tagsList}
      />
    </div>
  );
}

/** Clock and star icons for the History view-mode tabs. */
function HistoryTabIcon({
  kind,
  filled,
}: {
  kind: "all" | "favorites";
  filled?: boolean;
}) {
  if (kind === "favorites") {
    return (
      <svg
        className="h-3.5 w-3.5"
        fill={filled ? "currentColor" : "none"}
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
    );
  }
  return (
    <svg
      className="h-3.5 w-3.5"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
      />
    </svg>
  );
}

/** View mode switcher tabs between all recent aliases and starred favorites. */
function HistoryViewModeTabs({
  viewMode,
  recentCount,
  favoritesCount,
  onSelectAll,
  onSelectFavorites,
}: {
  viewMode: "all" | "favorites";
  recentCount: number;
  favoritesCount: number;
  onSelectAll: () => void;
  onSelectFavorites: () => void;
}) {
  return (
    <div className="mb-2.5 grid grid-cols-2 gap-1 rounded-xl bg-muted p-1">
      <Button
        onClick={onSelectAll}
        variant="ghost"
        className={`h-9 rounded-lg px-3 text-xs font-medium transition-all ${
          viewMode === "all"
            ? "bg-background text-foreground shadow-sm"
            : "text-muted-foreground hover:text-foreground dark:hover:text-foreground"
        }`}
      >
        <div className="flex items-center justify-center gap-1.5">
          <HistoryTabIcon kind="all" />
          {t("allCount", String(recentCount))}
        </div>
      </Button>
      <Button
        onClick={onSelectFavorites}
        variant="ghost"
        className={`h-9 rounded-lg px-3 text-xs font-medium transition-all ${
          viewMode === "favorites"
            ? "bg-background text-accent shadow-sm"
            : "text-muted-foreground hover:text-foreground dark:hover:text-foreground"
        }`}
      >
        <div className="flex items-center justify-center gap-1.5">
          <HistoryTabIcon kind="favorites" filled={viewMode === "favorites"} />
          {t("favoritesCount", String(favoritesCount))}
        </div>
      </Button>
    </div>
  );
}

/** Recent aliases list with search, filter, lifecycle status, pagination, notes, and bulk selection. */
export default function HistorySection({
  recentAliases,
  favorites,
  searchQuery,
  setSearchQuery,
  filterTag,
  setFilterTag,
  filterStatus = "all",
  setFilterStatus,
  sortBy,
  setSortBy,
  viewMode,
  setViewMode,
  currentPage,
  setCurrentPage,
  itemsPerPage,
  setItemsPerPage,
  isSelectMode,
  setIsSelectMode,
  selectedAliases,
  setSelectedAliases,
  filteredAliases,
  availableTags,
  canFillActiveTab,
  exportAliases,
  deleteSelected,
  toggleSelectAlias,
  toggleFavorite,
  copyToClipboard,
  onFillAlias,
  onUpdateNote,
  onUpdateStatus,
  onCopyGmailFilter,
  setQrAlias,
}: HistorySectionProps) {
  const [editingNoteAlias, setEditingNoteAlias] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState("");
  const [statusDraft, setStatusDraft] = useState<AliasStatus>("active");

  if (recentAliases.length === 0 && favorites.length === 0) return null;

  const allSelectedInView =
    filteredAliases.length > 0 &&
    selectedAliases.size === filteredAliases.length;
  const tagsList = availableTags ?? getAliasTags(recentAliases);
  const canEditEntry = Boolean(onUpdateNote || onUpdateStatus);

  /** Opens the inline note and status drawer prefilled for the selected alias. */
  const handleStartEditNote = (alias: Alias) => {
    setEditingNoteAlias(alias.email);
    setNoteDraft(alias.note || "");
    setStatusDraft(alias.status || "active");
  };

  /** Saves the edited note and lifecycle status and closes the drawer. */
  const handleSaveNote = async () => {
    if (!editingNoteAlias) return;
    if (onUpdateNote) {
      await onUpdateNote(editingNoteAlias, noteDraft);
    }
    if (onUpdateStatus) {
      await onUpdateStatus(editingNoteAlias, statusDraft);
    }
    setEditingNoteAlias(null);
    setNoteDraft("");
    setStatusDraft("active");
  };

  return (
    <div className="p-3">
      <HistoryHeaderBar
        viewMode={viewMode}
        recentCount={recentAliases.length}
        favoritesCount={favorites.length}
        isSelectMode={isSelectMode}
        onExport={exportAliases}
        onToggleSelectMode={() => {
          setIsSelectMode(!isSelectMode);
          setSelectedAliases(new Set());
        }}
      />

      {isSelectMode && (
        <HistoryBulkActionBar
          allSelectedInView={allSelectedInView}
          filteredCount={filteredAliases.length}
          selectedCount={selectedAliases.size}
          onToggleSelectAll={() =>
            setSelectedAliases(
              allSelectedInView
                ? new Set()
                : new Set(filteredAliases.map((a) => a.email)),
            )
          }
          onDeleteSelected={deleteSelected}
        />
      )}

      <HistoryViewModeTabs
        viewMode={viewMode}
        recentCount={recentAliases.length}
        favoritesCount={favorites.length}
        onSelectAll={() => setViewMode("all")}
        onSelectFavorites={() => {
          setViewMode("favorites");
          setIsSelectMode(false);
          setSelectedAliases(new Set());
        }}
      />

      {editingNoteAlias && canEditEntry && (
        <AliasManageDrawer
          editingAlias={editingNoteAlias}
          noteDraft={noteDraft}
          statusDraft={statusDraft}
          onNoteChange={setNoteDraft}
          onStatusChange={setStatusDraft}
          onSave={handleSaveNote}
          onCancel={() => setEditingNoteAlias(null)}
        />
      )}

      <HistoryFilterBar
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        filterTag={filterTag}
        setFilterTag={setFilterTag}
        filterStatus={filterStatus}
        setFilterStatus={setFilterStatus}
        sortBy={sortBy}
        setSortBy={setSortBy}
        tagsList={tagsList}
      />

      {/* Aliases list with pagination */}
      <HistoryList
        filteredAliases={filteredAliases}
        currentPage={currentPage}
        setCurrentPage={setCurrentPage}
        itemsPerPage={itemsPerPage}
        setItemsPerPage={setItemsPerPage}
        isSelectMode={isSelectMode}
        selectedAliases={selectedAliases}
        toggleSelectAlias={toggleSelectAlias}
        favorites={favorites}
        toggleFavorite={toggleFavorite}
        copyToClipboard={copyToClipboard}
        canFillActiveTab={canFillActiveTab}
        onFillAlias={onFillAlias}
        onStartEditNote={canEditEntry ? handleStartEditNote : undefined}
        onCopyGmailFilter={onCopyGmailFilter}
        setQrAlias={setQrAlias}
        viewMode={viewMode}
      />
    </div>
  );
}

/** Paginated list of aliases with copy, fill, filter, note/status, favorite, and QR actions. */
function HistoryList({
  filteredAliases,
  currentPage,
  setCurrentPage,
  itemsPerPage,
  setItemsPerPage,
  isSelectMode,
  selectedAliases,
  toggleSelectAlias,
  favorites,
  toggleFavorite,
  copyToClipboard,
  canFillActiveTab,
  onFillAlias,
  onStartEditNote,
  onCopyGmailFilter,
  setQrAlias,
  viewMode,
}: {
  filteredAliases: Alias[];
  currentPage: number;
  setCurrentPage: (page: number) => void;
  itemsPerPage: number;
  setItemsPerPage: (count: number) => void;
  isSelectMode: boolean;
  selectedAliases: Set<string>;
  toggleSelectAlias: (email: string) => void;
  favorites: string[];
  toggleFavorite: (email: string) => void;
  copyToClipboard: (email: string) => Promise<void>;
  canFillActiveTab?: boolean;
  onFillAlias?: (email: string, website?: string) => Promise<boolean>;
  onStartEditNote?: (alias: Alias) => void;
  onCopyGmailFilter?: (email: string) => Promise<void>;
  setQrAlias: (email: string | null) => void;
  viewMode: "all" | "favorites";
}) {
  const {
    items: paginatedAliases,
    totalItems,
    totalPages,
    startIndex,
    endIndex,
  } = paginateItems(filteredAliases, currentPage, itemsPerPage);
  const actionCount =
    2 +
    (canFillActiveTab ? 1 : 0) +
    (onStartEditNote ? 1 : 0) +
    (onCopyGmailFilter ? 1 : 0);
  const actionsWidth = `${actionCount * 22 + 12}px`;
  const emailWidth = `${Math.max(118, 286 - (isSelectMode ? 32 : 0) - (actionCount * 22 + 12))}px`;

  const columns = useMemo<TableColumn<Alias>[]>(
    () => [
      ...(isSelectMode
        ? [
            {
              key: "select",
              header: "",
              width: "32px",
              align: "center" as const,
              /** Renders the row selection checkbox. */
              cell: (alias: Alias) => (
                <Checkbox
                  checked={selectedAliases.has(alias.email)}
                  onCheckedChange={() => toggleSelectAlias(alias.email)}
                  aria-label={alias.email}
                />
              ),
            },
          ]
        : []),
      {
        key: "email",
        header: t("aliasColumn"),
        width: emailWidth,
        /** Renders the copyable alias cell with optional website and note metadata. */
        cell: (alias) => (
          <Tooltip content={t("copyEmailTooltip", alias.email)} side="top">
            <button
              type="button"
              onClick={() => copyToClipboard(alias.email)}
              className="block max-w-full cursor-pointer rounded px-1 py-0.5 text-left transition-colors hover:bg-muted"
              aria-label={t("copyToClipboard")}
            >
              <span
                className={`block truncate font-mono text-[12px] ${
                  alias.status === "burned"
                    ? "line-through text-destructive/80"
                    : alias.status === "archived"
                      ? "text-muted-foreground"
                      : "text-foreground"
                }`}
              >
                {shortenEmail(alias.email)}
              </span>
              {(alias.website ||
                alias.note ||
                (alias.useCount && alias.useCount > 1) ||
                (alias.status && alias.status !== "active")) && (
                <span className="block truncate text-[10px] text-muted-foreground">
                  {[
                    alias.website,
                    alias.note,
                    alias.useCount && alias.useCount > 1
                      ? `×${alias.useCount}`
                      : undefined,
                    alias.status === "burned"
                      ? t("statusBurned")
                      : alias.status === "archived"
                        ? t("statusArchived")
                        : undefined,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              )}
            </button>
          </Tooltip>
        ),
        /** Provides the sortable email value for table sorting. */
        sortValue: (alias) => alias.email,
      },
      {
        key: "actions",
        header: "",
        width: actionsWidth,
        align: "left",
        /** Renders row autofill, favorite, note, and QR actions. */
        cell: (alias) => {
          const isFavorited = favorites.includes(alias.email);

          return (
            <div className="flex w-max items-center gap-0.5 rounded-md border border-border bg-background p-0.5 shadow-sm">
              {canFillActiveTab && onFillAlias && (
                <Tooltip content={t("fillOnPage")}>
                  <Button
                    onClick={() => onFillAlias(alias.email, alias.website)}
                    variant="ghost"
                    size="icon"
                    className="h-[22px] w-[22px] rounded p-0 text-muted-foreground transition-colors hover:bg-background hover:text-primary focus:outline-none"
                    aria-label={t("fillOnPage")}
                  >
                    <Send className="h-3 w-3" />
                  </Button>
                </Tooltip>
              )}
              {onStartEditNote && (
                <Tooltip content={alias.note ? alias.note : t("editNote")}>
                  <Button
                    onClick={() => onStartEditNote(alias)}
                    variant="ghost"
                    size="icon"
                    className={`h-[22px] w-[22px] rounded p-0 transition-colors hover:bg-background focus:outline-none ${
                      alias.note || (alias.status && alias.status !== "active")
                        ? "text-primary hover:text-primary"
                        : "text-muted-foreground hover:text-primary"
                    }`}
                    aria-label={t("editNote")}
                  >
                    <StickyNote className="h-3 w-3" />
                  </Button>
                </Tooltip>
              )}
              {onCopyGmailFilter && (
                <Tooltip content={t("copyGmailFilter")}>
                  <Button
                    onClick={() => onCopyGmailFilter(alias.email)}
                    variant="ghost"
                    size="icon"
                    className="h-[22px] w-[22px] rounded p-0 text-muted-foreground transition-colors hover:bg-background hover:text-primary focus:outline-none"
                    aria-label={t("copyGmailFilter")}
                  >
                    <Filter className="h-3 w-3" />
                  </Button>
                </Tooltip>
              )}
              <Tooltip content={t("showQrCode")}>
                <Button
                  onClick={() => setQrAlias(alias.email)}
                  variant="ghost"
                  size="icon"
                  className="h-[22px] w-[22px] rounded p-0 text-muted-foreground transition-colors hover:bg-background hover:text-primary focus:outline-none"
                  aria-label={t("showQrCode")}
                >
                  <QrCode className="h-3.5 w-3.5" />
                </Button>
              </Tooltip>
              <Tooltip
                content={
                  isFavorited ? t("removeFromFavorites") : t("addToFavorites")
                }
              >
                <Button
                  onClick={() => toggleFavorite(alias.email)}
                  variant="ghost"
                  size="icon"
                  className={`h-[22px] w-[22px] rounded p-0 transition-colors hover:bg-background focus:outline-none ${
                    isFavorited
                      ? "text-accent hover:text-accent"
                      : "text-muted-foreground hover:text-accent"
                  }`}
                  aria-label={
                    isFavorited ? t("removeFromFavorites") : t("addToFavorites")
                  }
                >
                  <Star
                    className="h-3.5 w-3.5"
                    fill={isFavorited ? "currentColor" : "none"}
                  />
                </Button>
              </Tooltip>
            </div>
          );
        },
      },
    ],
    [
      actionsWidth,
      canFillActiveTab,
      copyToClipboard,
      emailWidth,
      favorites,
      isSelectMode,
      onCopyGmailFilter,
      onFillAlias,
      onStartEditNote,
      selectedAliases,
      setQrAlias,
      toggleFavorite,
      toggleSelectAlias,
    ],
  );

  if (filteredAliases.length === 0 && viewMode === "favorites") {
    return (
      <div className="text-center py-8 text-muted-foreground">
        <svg
          className="w-12 h-12 mx-auto mb-3 text-muted-foreground dark:text-muted-foreground"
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
        <p className="text-sm font-medium mb-1">{t("noFavoritesYet")}</p>
        <p className="text-xs">{t("starEmailsHint")}</p>
      </div>
    );
  }

  if (filteredAliases.length === 0) {
    return (
      <div className="text-center py-6 text-muted-foreground">
        <svg
          className="w-10 h-10 mx-auto mb-2 text-muted-foreground dark:text-muted-foreground"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
          />
        </svg>
        <p className="text-sm font-medium mb-1">{t("noResultsFound")}</p>
        <p className="text-xs">{t("differentSearchHint")}</p>
      </div>
    );
  }

  // skipcq: JS-0415
  return (
    <div className="space-y-1.5">
      <Table
        data={paginatedAliases}
        columns={columns}
        getRowId={(alias) => alias.email}
        rowHeight={48}
        height="auto"
        defaultSort={null}
        emptyState={t("noResultsFound")}
        className="rounded-xl bg-card shadow-sm [&>div]:overflow-x-hidden [&_td]:min-w-0 [&_td]:px-2 [&_th]:bg-muted/80 [&_th]:px-2 [&_th]:text-foreground"
      />

      {totalPages > 1 && (
        <Pagination
          currentPage={currentPage}
          setCurrentPage={setCurrentPage}
          totalPages={totalPages}
          itemsPerPage={itemsPerPage}
          setItemsPerPage={setItemsPerPage}
          startIndex={startIndex}
          endIndex={endIndex}
          totalItems={totalItems}
        />
      )}
    </div>
  );
}

/** Pagination controls. */
function Pagination({
  currentPage,
  setCurrentPage,
  totalPages,
  itemsPerPage,
  setItemsPerPage,
  startIndex,
  endIndex,
  totalItems,
}: {
  currentPage: number;
  setCurrentPage: (page: number) => void;
  totalPages: number;
  itemsPerPage: number;
  setItemsPerPage: (count: number) => void;
  startIndex: number;
  endIndex: number;
  totalItems: number;
}) {
  // skipcq: JS-0415
  return (
    // skipcq: JS-0415
    <div className="mt-3 rounded-xl border border-border bg-background p-2.5">
      <div className="flex flex-col gap-2.5">
        {/* Page info */}
        <div className="flex items-center justify-between gap-2">
          <div className="text-[11px] font-medium text-muted-foreground">
            {t("showingRange", [
              String(startIndex + 1),
              String(Math.min(endIndex, totalItems)),
              String(totalItems),
            ])}
          </div>
          <Select
            value={String(itemsPerPage)}
            onValueChange={(value) => {
              setItemsPerPage(Number(value));
              setCurrentPage(1);
            }}
            className="w-24"
          >
            <SelectTrigger className="min-h-8 rounded-lg bg-muted/50 px-2 py-1 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="5">{t("perPage", "5")}</SelectItem>
              <SelectItem value="10">{t("perPage", "10")}</SelectItem>
              <SelectItem value="20">{t("perPage", "20")}</SelectItem>
              <SelectItem value="50">{t("perPage", "50")}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Navigation buttons */}
        <div className="flex items-center justify-center gap-1">
          <Button
            onClick={() => setCurrentPage(1)}
            disabled={currentPage === 1}
            variant="ghost"
            size="icon"
            className="h-8 w-8 rounded-lg p-0 text-[0] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-30"
            aria-label={t("firstPage")}
          >
            <ChevronsLeft className="h-3.5 w-3.5" />⟪
          </Button>
          <Button
            onClick={() => setCurrentPage(currentPage - 1)}
            disabled={currentPage === 1}
            variant="ghost"
            size="icon"
            className="h-8 w-8 rounded-lg p-0 text-[0] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-30"
            aria-label={t("previousPage")}
          >
            <ChevronLeft className="h-3.5 w-3.5" />←
          </Button>
          <div className="flex items-center gap-1">
            {Array.from({ length: totalPages }, (_, i) => i + 1)
              .filter(
                (page) =>
                  page === 1 ||
                  page === totalPages ||
                  Math.abs(page - currentPage) <= 1,
              )
              .map((page, index, array) => {
                const prevPage = array[index - 1];
                const showEllipsis = prevPage && page - prevPage > 1;

                return (
                  <div key={page} className="flex items-center gap-1">
                    {showEllipsis && (
                      <span className="px-1 text-muted-foreground">...</span>
                    )}
                    <Button
                      onClick={() => setCurrentPage(page)}
                      variant={currentPage === page ? "primary" : "ghost"}
                      size="icon"
                      className={`h-8 w-8 rounded-lg p-0 text-xs transition-colors ${
                        currentPage === page
                          ? "bg-primary text-primary-foreground font-medium"
                          : "text-foreground hover:bg-muted"
                      }`}
                      aria-label={t("pageLabel", String(page))}
                    >
                      {page}
                    </Button>
                  </div>
                );
              })}
          </div>
          <Button
            onClick={() => setCurrentPage(currentPage + 1)}
            disabled={currentPage === totalPages}
            variant="ghost"
            size="icon"
            className="h-8 w-8 rounded-lg p-0 text-[0] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-30"
            aria-label={t("nextPage")}
          >
            <ChevronRight className="h-3.5 w-3.5" />→
          </Button>
          <Button
            onClick={() => setCurrentPage(totalPages)}
            disabled={currentPage === totalPages}
            variant="ghost"
            size="icon"
            className="h-8 w-8 rounded-lg p-0 text-[0] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-30"
            aria-label={t("lastPage")}
          >
            <ChevronsRight className="h-3.5 w-3.5" />⟫
          </Button>
        </div>
      </div>
    </div>
  );
}
