# Reference Interaction Audit — Designed to Scale

**Audited URL:** `https://designed-to-scale.vercel.app/`  
**Method:** Headless Chromium via Playwright (`scripts/audit-browsers.mjs`) with JavaScript enabled, 1440×900 viewport, screenshots captured at `docs/screenshots/ref-home.png` and `docs/screenshots/ref-step-after.png`.

## 1. Inspected Lesson: *01. Foundations / Lesson 1 of 3 — How a Request Travels* (10 Steps)

### Initial State (Step 1 / 10 — `Hit Enter`)
- **Initial Diagram:** Isometric warm-paper grid showing **only** the user (`you`) and laptop (`https://shop.example`). Future servers, DNS resolvers, and databases are **hidden** until introduced by a step (progressive disclosure).
- **Metric Strip:** `DNS LOOKUP: -`, `CONNECT: -`, `REQUEST + SERVER: -`, `DOWNLOAD: -`, `TOTAL: -`.
- **Right Panel:** `STEP 1 / 10` (`PROBLEM` badge), title *"Users say the shop feels slow"*, concise prose, purple `KEY IDEA` callout, `← Back` (disabled), dominant green `Next: Find address →` button, keyboard hint (`← → step · R replay · Space pause`), and `YOU'LL LEARN` checklist.
- **Bottom Timeline:** 10 numbered step nodes (`1 Hit Enter` active in green through `10 Recap`).

### Step Transition (Clicking `Next: Find address →` → Step 2 / 10 — `Find the address (DNS)`)
- **Newly Active Component:** `DNS resolver` isometric amber node appears on the right with output annotation `→ 203.0.113.7`.
- **Active Connection & Payload:** Animated dashed path from laptop to DNS resolver showing the DNS query and IP resolution.
- **Metrics Updated:** `DNS LOOKUP` highlights in green with `20 ms`; `TOTAL` updates to `20 ms`.
- **Right Panel Updated:** `STEP 2 / 10` (`TECHNIQUE`), explanation of DNS resolution, green `GOOD TO KNOW` callout on TTL caching, and `WHAT CHANGED` diff (`+ DNS resolver`, `+ Lookup: 20 ms`).
- **Checklist Updated:** First item (`What DNS does and why it is cached`) automatically checks off.
- **Previous (`← Back`):** Restores Step 1 state, hides `DNS resolver`, and resets `DNS LOOKUP` & `TOTAL` metrics back to `-`.
- **Replay (`Replay`) & Pause (`Pause`):** Replays only the current step's packet/connection transition without advancing the step index.

## 2. Core Architectural & Educational Principles Extracted
1. **Progressive Disclosure on the Canvas:** Never render the entire 10-node architecture on Step 1; introduce nodes only when the step needs them.
2. **Single Authoritative Step State:** Diagram, metrics, `WHAT CHANGED` diff, `YOU'LL LEARN` checklist, timeline, and Next/Back buttons all derive from one step index.
3. **One Dominant CTA:** `Next: <Next Step Title> →` is the single primary green action per step.
4. **Simultaneous Visibility:** Left curriculum sidebar, center diagram + metrics + timeline, and right step explanation sit side-by-side on desktop without vertical scrolling between diagram and explanation.
5. **Inaccessible / Gated Lessons:** Only the public landing lesson (*How a Request Travels*) was interacted with in full; paid/locked chapters were not claimed as tested.
