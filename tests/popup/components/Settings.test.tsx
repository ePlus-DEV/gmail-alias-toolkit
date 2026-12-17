import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Settings from "../../../entrypoints/popup/components/Settings";
import { getAccountStorageKey } from "../../../entrypoints/popup/utils";

const mockStorage: Record<string, unknown> = {};

describe("Settings", () => {
  beforeEach(() => {
    for (const key of Object.keys(mockStorage)) {
      // eslint-disable-next-line @typescript-eslint/no-dynamic-delete
      delete mockStorage[key];
    }

    vi.stubGlobal("browser", {
      i18n: {
        getMessage: vi.fn((key: string, subs?: string | string[]) => {
          const val = Array.isArray(subs) ? subs[0] : subs;
          return val ? `${key}:${val}` : key;
        }),
      },
      runtime: {
        getManifest: vi.fn(() => ({ version: "1.3.4" })),
      },
      storage: {
        local: {
          get: vi.fn((keys: string | string[]) => {
            const list = Array.isArray(keys) ? keys : [keys];
            const result: Record<string, unknown> = {};
            for (const key of list) {
              if (key in mockStorage) result[key] = mockStorage[key];
            }
            return Promise.resolve(result);
          }),
          set: vi.fn((data: Record<string, unknown>) => {
            Object.assign(mockStorage, data);
            return Promise.resolve();
          }),
          remove: vi.fn((keys: string[]) => {
            for (const key of keys) {
              // eslint-disable-next-line @typescript-eslint/no-dynamic-delete
              delete mockStorage[key];
            }
            return Promise.resolve();
          }),
        },
        onChanged: {
          addListener: vi.fn(),
          removeListener: vi.fn(),
        },
      },
    });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("preserves account storage when editing only email casing", async () => {
    const originalEmail = "User@gmail.com";
    const historyKey = getAccountStorageKey(
      originalEmail,
      "gmail_alias_recent",
    );
    const statsKey = getAccountStorageKey(originalEmail, "alias_stats");

    mockStorage.email_accounts = [
      { id: "acc-1", email: originalEmail, label: "Personal", isActive: true },
    ];
    mockStorage[historyKey] = [
      { email: "User+shop@gmail.com", timestamp: 1000 },
    ];
    mockStorage[statsKey] = { total: 1, tags: { shop: 1 } };

    render(
      <Settings isOpen onClose={vi.fn()} onClearHistory={vi.fn()} />,
    );

    fireEvent.click(screen.getByRole("button", { name: "accounts" }));

    await waitFor(() => {
      expect(screen.getByText("User@gmail.com")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "editAccount" }));
    const emailInput = screen.getByDisplayValue("User@gmail.com");
    fireEvent.change(emailInput, { target: { value: "user@gmail.com" } });
    fireEvent.click(screen.getByRole("button", { name: "saveChanges" }));

    await waitFor(() => {
      expect(screen.getByText("user@gmail.com")).toBeInTheDocument();
    });

    expect(mockStorage[historyKey]).toEqual([
      { email: "User+shop@gmail.com", timestamp: 1000 },
    ]);
    expect(mockStorage[statsKey]).toEqual({ total: 1, tags: { shop: 1 } });
  });
});
