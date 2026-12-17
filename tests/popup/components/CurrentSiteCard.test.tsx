import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import CurrentSiteCard from "../../../src/components/alias/CurrentSiteCard";

describe("CurrentSiteCard", () => {
  beforeEach(() => {
    vi.stubGlobal("browser", {
      i18n: {
        getMessage: vi.fn((key: string, subs?: string | string[]) => {
          const val = Array.isArray(subs) ? subs[0] : subs;
          return val ? `${key}:${val}` : key;
        }),
      },
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("renders nothing when URL has no normalizable website", () => {
    const { container } = render(
      <CurrentSiteCard
        activeUrl="chrome://extensions"
        activeEmail="me@gmail.com"
        previousAlias={null}
        activeRule={null}
        customPresets={[]}
        onCopyAlias={vi.fn()}
        onFillAlias={vi.fn()}
        onSaveRule={vi.fn()}
        onDeleteRule={vi.fn()}
      />,
    );

    expect(container.firstChild).toBeNull();
  });

  it("triggers one-click generate and fill and saves a site rule", async () => {
    const onFillAlias = vi.fn().mockResolvedValue(true);
    const onSaveRule = vi.fn().mockResolvedValue({
      site: "github.com",
      tag: "dev",
      mode: "reuse",
      updatedAt: 1,
    });

    render(
      <CurrentSiteCard
        activeUrl="https://github.com/login"
        activeEmail="me@gmail.com"
        previousAlias="me+github@gmail.com"
        activeRule={null}
        customPresets={[{ id: "1", label: "Dev", tag: "dev" }]}
        onCopyAlias={vi.fn()}
        onFillAlias={onFillAlias}
        onSaveRule={onSaveRule}
        onDeleteRule={vi.fn()}
      />,
    );

    expect(screen.getByText("github.com")).toBeInTheDocument();
    expect(screen.getByText("me+github@gmail.com")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /generateAndFill/i }));
    await waitFor(() => {
      expect(onFillAlias).toHaveBeenCalledWith(
        "me+github@gmail.com",
        "github",
      );
    });

    fireEvent.click(screen.getByRole("button", { name: "saveSiteRule" }));
    fireEvent.click(screen.getByRole("button", { name: "+dev" }));
    fireEvent.click(screen.getByRole("button", { name: "saveRule" }));

    await waitFor(() => {
      expect(onSaveRule).toHaveBeenCalledWith({
        site: "github.com",
        tag: "dev",
        mode: "reuse",
      });
    });
  });
});
