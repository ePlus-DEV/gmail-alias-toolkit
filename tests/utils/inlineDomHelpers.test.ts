import { beforeEach, describe, expect, it } from "vitest";
import {
  findOpenShadowRoots,
  isElementVisibleForHelper,
  querySelectorAllDeep,
} from "../../src/utils/inlineDomHelpers";

describe("inlineDomHelpers", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  it("finds email inputs across nested open Shadow DOM trees", () => {
    const lightInput = document.createElement("input");
    lightInput.type = "email";
    document.body.appendChild(lightInput);

    const outerHost = document.createElement("div");
    const outerShadow = outerHost.attachShadow({ mode: "open" });
    const innerHost = document.createElement("div");
    const innerShadow = innerHost.attachShadow({ mode: "open" });
    const shadowInput = document.createElement("input");
    shadowInput.type = "email";

    innerShadow.appendChild(shadowInput);
    outerShadow.appendChild(innerHost);
    document.body.appendChild(outerHost);

    const matches = querySelectorAllDeep<HTMLInputElement>(
      document,
      'input[type="email"]',
    );
    expect(matches).toEqual([lightInput, shadowInput]);
    expect(findOpenShadowRoots(document)).toEqual([outerShadow, innerShadow]);
  });

  it("evaluates visibility safely for light DOM and shadow-hosted inputs", () => {
    const host = document.createElement("div");
    const shadow = host.attachShadow({ mode: "open" });
    const input = document.createElement("input");
    Object.defineProperty(input, "offsetWidth", {
      value: 220,
      configurable: true,
    });
    shadow.appendChild(input);
    document.body.appendChild(host);

    expect(isElementVisibleForHelper(input)).toBe(true);

    input.style.display = "none";
    expect(isElementVisibleForHelper(input)).toBe(false);
  });
});
