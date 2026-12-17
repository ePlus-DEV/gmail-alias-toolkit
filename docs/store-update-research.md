# Store-Backed Extension Update Research (#84)

This document summarizes the technical findings, cross-browser API behavior, architecture decisions, and remaining live-Store verification steps for [Issue #84](https://github.com/ePlus-DEV/gmail-alias-toolkit/issues/84).

## 1. Cross-Browser API Matrix

| Capability | Chrome / Edge / Brave (MV3) | Firefox (AMO MV2 / MV3) | Manual ZIP / `Load unpacked` |
| --- | --- | --- | --- |
| `runtime.requestUpdateCheck()` | Supported (returns MV3 `{ status, version? }` or polyfill `[status, details]`; heavily throttled if polled repeatedly) | **Not supported** (`undefined` at runtime; Firefox checks AMO automatically in the background) | Present in Chromium, but returns `no_update` without a Store `update_url` |
| `runtime.onUpdateAvailable` | Supported; fires with `{ version }` once downloaded | Supported; fires with `{ version }` when Gecko stages an AMO update | Not triggered without an update manifest |
| `runtime.reload()` | Applies staged update immediately | Applies staged update immediately | Reloads local extension |
| Store-managed `manifest.update_url` | Injected automatically into Store-signed CRX builds (`clients2.google.com/...` / `edge.microsoft.com/...`) | Self-managed by AMO unless self-hosted | Absent (`undefined`) |

## 2. Decisions & Architecture Implemented

1. **Data source (`browser.runtime` only, zero external network fetches):**
   - Preserve the privacy boundary (`data_collection_permissions.required: ["none"]`, no external `fetch()` to GitHub/Store endpoints from extension code).
   - Normalize both Chromium MV3 object responses (`{ status, version? }`), callback details (`{ status, details: { version? } }`), and `webextension-polyfill` tuples (`[status, { version? }]`) in `normalizeRuntimeUpdateCheckResult()`.
2. **Popup-close lifecycle (`entrypoints/background.ts` + storage sync):**
   - Because popups typically close before an asynchronous Store download completes, `entrypoints/background.ts` registers `runtime.onUpdateAvailable` at top level and calls `persistReadyExtensionUpdate()` so `{ status: "ready", availableVersion }` survives popup unmount.
   - `runtime.onInstalled` and `runtime.onStartup` call `clearStaleExtensionUpdate()` so cached update prompts disappear automatically once the browser upgrades the extension or applies `runtime.reload()`.
   - `ExtensionUpdateBanner.tsx` guards post-`await` state mutations with a mounted ref and disables both action buttons while an explicit check is running.
3. **Throttling, staged rollouts & missing `version` safety:**
   - Automatic `requestUpdateCheck()` runs at most once every 24 hours (`UPDATE_CHECK_INTERVAL_MS`); explicit `"Check & update"` clicks bypass the timer.
   - `"Later"` persists a 7-day snooze keyed by `dismissedVersion` (`UPDATE_SNOOZE_MS`), while any newer version (`compareExtensionVersions`) clears or overrides stale state immediately.
   - If `update_available` arrives without a valid `version` string, state never surfaces a broken `"vundefined"` banner and waits for `onUpdateAvailable`.
   - Under staged Store rollouts, Store servers decide per-client visibility natively, so only devices offered the update see `update_available` / `onUpdateAvailable`.
4. **Manual ZIP / `Load unpacked` separation (`resolveUpdateInstallSource`):**
   - Without requesting extra permissions (such as `"management"`), `shouldAttemptStoreUpdateCheck()` skips `requestUpdateCheck()` polling when `runtime.requestUpdateCheck` is unavailable (Firefox) or when `manifest.update_url` is missing (Chromium `Load unpacked` / manual ZIP).
   - Passive `onUpdateAvailable` listeners stay active so browser-managed AMO or enterprise-hosted installs still surface ready updates.

## 3. Remaining Live-Store Verification Checklist (Issue #84 Gate)

Unit/component tests validate state transitions, API payload shapes, background persistence, and unpacked separation via mocked browser runtime APIs. Before closing Issue #84, complete live Store verification:

### Chrome-family (Chrome / Edge / Brave)
- [ ] Publish an older build (`vN`) to a private/trusted-testers Chrome Web Store item (and optional Edge beta listing) and install from Store.
- [ ] Publish a newer build (`vN+1`) (including staged rollout test).
- [ ] Confirm `requestUpdateCheck()` returns `update_available` and verify `version` presence/throttling behavior across Chrome, Edge, and Brave.
- [ ] Close the popup immediately and verify background `onUpdateAvailable` persists `"ready"` in `browser.storage.local`.
- [ ] Open the popup, click **Apply update** (`runtime.reload()`), and confirm stale prompt state clears via `onInstalled`.

### Firefox (AMO)
- [ ] Test an older-to-newer AMO-listed or temporary signed test add-on update path.
- [ ] Confirm Firefox skips `requestUpdateCheck()` without errors and compare `onUpdateAvailable` / reload lifecycle behavior with Chromium.
- [ ] Record final go/no-go decision on Issue #84.
