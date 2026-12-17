/** Collects elements matching `selector` across `root` and nested open Shadow DOM trees. */
export function querySelectorAllDeep<T extends Element>(
  root: ParentNode,
  selector: string,
): T[] {
  const results: T[] = [];
  const seenElements = new Set<Element>();
  const visitedRoots = new Set<ParentNode>();
  const queue: ParentNode[] = [root];

  while (queue.length > 0) {
    const currentRoot = queue.shift();
    if (!currentRoot || visitedRoots.has(currentRoot)) continue;
    visitedRoots.add(currentRoot);

    for (const match of currentRoot.querySelectorAll<T>(selector)) {
      if (!seenElements.has(match)) {
        seenElements.add(match);
        results.push(match);
      }
    }

    for (const el of currentRoot.querySelectorAll("*")) {
      if (el.shadowRoot && !visitedRoots.has(el.shadowRoot)) {
        queue.push(el.shadowRoot);
      }
    }
  }

  return results;
}

/** Collects all open ShadowRoot instances reachable from `root`. */
export function findOpenShadowRoots(root: ParentNode): ShadowRoot[] {
  const shadowRoots: ShadowRoot[] = [];
  const visitedRoots = new Set<ParentNode>();
  const queue: ParentNode[] = [root];

  while (queue.length > 0) {
    const currentRoot = queue.shift();
    if (!currentRoot || visitedRoots.has(currentRoot)) continue;
    visitedRoots.add(currentRoot);

    for (const el of currentRoot.querySelectorAll("*")) {
      if (el.shadowRoot && !visitedRoots.has(el.shadowRoot)) {
        shadowRoots.push(el.shadowRoot);
        queue.push(el.shadowRoot);
      }
    }
  }

  return shadowRoots;
}

/** Returns whether an input is visibly rendered across light DOM or open Shadow DOM. */
export function isElementVisibleForHelper(element: HTMLElement): boolean {
  if (!element.isConnected || element.hidden) return false;
  if (
    element.style.display === "none" ||
    element.style.visibility === "hidden"
  ) {
    return false;
  }

  const style = window.getComputedStyle(element);
  if (style.display === "none" || style.visibility === "hidden") return false;

  const rootNode = element.getRootNode();
  const isShadowHosted =
    typeof ShadowRoot !== "undefined" && rootNode instanceof ShadowRoot;
  if (isShadowHosted && rootNode.host instanceof HTMLElement) {
    const hostStyle = window.getComputedStyle(rootNode.host);
    if (
      rootNode.host.hidden ||
      rootNode.host.style.display === "none" ||
      hostStyle.display === "none" ||
      hostStyle.visibility === "hidden"
    ) {
      return false;
    }
  }

  const hasPositionContext =
    element.offsetParent !== null ||
    style.position === "fixed" ||
    isShadowHosted;
  const width = Math.max(
    element.offsetWidth,
    element.getBoundingClientRect?.().width ?? 0,
  );

  return hasPositionContext && width > 50;
}
