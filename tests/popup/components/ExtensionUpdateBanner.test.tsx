import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ExtensionUpdateBanner from "../../../src/components/alias/ExtensionUpdateBanner";
import { EXTENSION_UPDATE_STORAGE_KEY } from "../../../src/utils/extensionUpdate";

interface MockBrowserOptions {
  version?: string;
  updateUrl?: string;
  initialStorage?: Record<string, unknown>;
  requestUpdateCheck?: () => Promise<unknown>;
  includeRequestUpdateCheck?: boolean;
}

/** Creates a mock browser extension runtime + storage harness for update banner tests. */
function setupMockBrowser(options: MockBrowserOptions = {}) {
  const storageData: Record<string, unknown> = {
    ...(options.initialStorage ?? {}),
  };
  const updateListeners = new Set<(details: { version: string }) => void>();
  const storageListeners = new Set<
    (changes: Record<string, { newValue?: unknown }>, areaName: string) => void
  >();

  const reload = vi.fn();
  const requestUpdateCheck =
    options.includeRequestUpdateCheck === false
      ? undefined
      : (options.requestUpdateCheck ??
        vi.fn().mockResolvedValue({ status: "no_update" }));

  vi.stubGlobal("browser", {
    i18n: {
      getUILanguage: vi.fn(() => "en"),
      getMessage: vi.fn(() => ""),
    },
    runtime: {
      getManifest: vi.fn(() => ({
        version: options.version ?? "1.3.4",
        ...(options.updateUrl ? { update_url: options.updateUrl } : {}),
      })),
      reload,
      ...(requestUpdateCheck ? { requestUpdateCheck } : {}),
      onUpdateAvailable: {
        addListener: vi.fn((fn: (details: { version: string }) => void) => {
          updateListeners.add(fn);
        }),
        removeListener: vi.fn((fn: (details: { version: string }) => void) => {
          updateListeners.delete(fn);
        }),
      },
    },
    storage: {
      local: {
        get: vi.fn((key: string) =>
          Promise.resolve({ [key]: storageData[key] }),
        ),
        set: vi.fn((patch: Record<string, unknown>) => {
          Object.assign(storageData, patch);
          return Promise.resolve();
        }),
      },
      onChanged: {
        addListener: vi.fn(
          (
            fn: (
              changes: Record<string, { newValue?: unknown }>,
              areaName: string,
            ) => void,
          ) => {
            storageListeners.add(fn);
          },
        ),
        removeListener: vi.fn(
          (
            fn: (
              changes: Record<string, { newValue?: unknown }>,
              areaName: string,
            ) => void,
          ) => {
            storageListeners.delete(fn);
          },
        ),
      },
    },
  });

  return {
    storageData,
    reload,
    requestUpdateCheck,
    updateListeners,
    emitUpdateAvailable: async (version: string) => {
      await act(async () => {
        for (const fn of updateListeners) {
          await fn({ version });
        }
      });
    },
  };
}

describe("ExtensionUpdateBanner", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("checks Store updates when update_url is present, triggers reload on ready, and supports snooze", async () => {
    const requestUpdateCheck = vi
      .fn()
      .mockResolvedValue(["update_available", { version: "1.4.0" }]);
    const { reload, storageData, emitUpdateAvailable } = setupMockBrowser({
      version: "1.3.4",
      updateUrl: "https://clients2.google.com/service/update2/crx",
      requestUpdateCheck,
    });

    render(<ExtensionUpdateBanner />);

    await waitFor(() => {
      expect(screen.getByText(/Update available/i)).toBeInTheDocument();
    });
    expect(requestUpdateCheck).toHaveBeenCalledTimes(1);
    expect(screen.getByText(/v1\.4\.0/i)).toBeInTheDocument();

    await emitUpdateAvailable("1.4.0");
    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /Apply update/i }),
      ).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /Apply update/i }));
    expect(reload).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: /Later/i }));
    await waitFor(() => {
      expect(screen.queryByRole("status")).not.toBeInTheDocument();
    });
    expect(
      (
        storageData[EXTENSION_UPDATE_STORAGE_KEY] as {
          dismissedVersion?: string;
        }
      ).dismissedVersion,
    ).toBe("1.4.0");
  });

  it("skips Store polling on manual unpacked installs without update_url", async () => {
    const requestUpdateCheck = vi.fn();
    const { emitUpdateAvailable } = setupMockBrowser({
      version: "1.3.4",
      requestUpdateCheck,
    });

    render(<ExtensionUpdateBanner />);
    await act(async () => {
      await Promise.resolve();
    });

    expect(requestUpdateCheck).not.toHaveBeenCalled();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();

    await emitUpdateAvailable("1.4.0");
    expect(screen.getByRole("status")).toBeInTheDocument();
  });

  it("guards state updates if popup unmounts while an explicit check is in flight", async () => {
    let resolveCheck: (val: unknown) => void = () => undefined;
    const requestUpdateCheck = vi
      .fn()
      .mockResolvedValueOnce({ status: "update_available", version: "1.4.0" })
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveCheck = resolve;
          }),
      );

    setupMockBrowser({
      version: "1.3.4",
      updateUrl: "https://clients2.google.com/service/update2/crx",
      requestUpdateCheck,
    });

    const { unmount } = render(<ExtensionUpdateBanner />);
    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /Check & update/i }),
      ).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /Check & update/i }));
    unmount();

    await act(async () => {
      resolveCheck({ status: "update_available", version: "1.4.0" });
      await Promise.resolve();
    });
  });
});
