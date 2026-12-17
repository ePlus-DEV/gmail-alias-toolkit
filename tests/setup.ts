import "@testing-library/jest-dom";
import { vi } from "vitest";

Object.defineProperty(globalThis, "browser", {
  value: {
    storage: {
      onChanged: {
        addListener: vi.fn(),
        removeListener: vi.fn(),
      },
      local: {
        get: vi.fn().mockResolvedValue({}),
        set: vi.fn(() => Promise.resolve()),
        onChanged: {
          addListener: vi.fn(),
          removeListener: vi.fn(),
        },
      },
    },
  },
  writable: true,
  configurable: true,
});

Object.defineProperty(navigator, "clipboard", {
  value: { writeText: vi.fn(() => Promise.resolve()) },
  writable: true,
  configurable: true,
});

if (typeof globalThis.ResizeObserver === "undefined") {
  /** Minimal JSDOM ResizeObserver stub tracking observed elements during tests. */
  class ResizeObserverStub {
    private observed = new Set<Element>();

    /** Registers a DOM element as observed in the test environment. */
    observe(target: Element): void {
      this.observed.add(target);
    }

    /** Unregisters a DOM element from observation in the test environment. */
    unobserve(target: Element): void {
      this.observed.delete(target);
    }

    /** Clears all tracked elements in the test environment. */
    disconnect(): void {
      this.observed.clear();
    }
  }

  globalThis.ResizeObserver =
    ResizeObserverStub as unknown as typeof ResizeObserver;
}
