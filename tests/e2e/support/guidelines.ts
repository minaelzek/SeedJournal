import type { Page } from "@playwright/test";

export interface GuidelineIssue {
  rule: string;
  detail: string;
}

export async function collectGuidelineIssues(
  page: Page,
  options: { mobile: boolean },
): Promise<GuidelineIssue[]> {
  return page.evaluate((opts) => {
    const issues: Array<{ rule: string; detail: string }> = [];
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const docWidth = document.documentElement.scrollWidth;
    if (docWidth > viewportWidth + 1) {
      issues.push({
        rule: "horizontal-overflow",
        detail: `document scrollWidth ${docWidth} exceeds viewport ${viewportWidth}`,
      });
    }

    const skip = (element: Element): boolean => {
      if (!(element instanceof HTMLElement)) return true;
      if (element.closest("[aria-hidden='true'], [hidden], [inert]")) return true;
      if (element.classList.contains("sr-only") || element.closest(".sr-only")) {
        return true;
      }
      if (element.classList.contains("sj-skip-link") && !element.matches(":focus")) {
        return true;
      }
      const style = getComputedStyle(element);
      if (
        style.display === "none" ||
        style.visibility === "hidden" ||
        Number(style.opacity) === 0
      ) {
        return true;
      }
      return false;
    };

    const interactiveSelector = [
      "a[href]",
      "button",
      "input:not([type='hidden'])",
      "select",
      "textarea",
      "summary",
      "[role='button']",
      "[role='link']",
      "[role='tab']",
      "[role='menuitem']",
      "[role='switch']",
      "[role='checkbox']",
      "[tabindex]:not([tabindex='-1'])",
    ].join(",");

    const interactive = [...document.querySelectorAll(interactiveSelector)].filter(
      (element) => !skip(element),
    ) as HTMLElement[];

    const boxes = interactive.map((element) => {
      let rect = element.getBoundingClientRect();
      if (
        element instanceof HTMLInputElement &&
        (element.type === "checkbox" || element.type === "radio")
      ) {
        const label =
          element.closest("label") ||
          (element.id
            ? document.querySelector(`label[for="${CSS.escape(element.id)}"]`)
            : null);
        if (label instanceof HTMLElement) {
          const labelRect = label.getBoundingClientRect();
          if (labelRect.width * labelRect.height > rect.width * rect.height) {
            rect = labelRect;
          }
        }
      }
      return { element, rect };
    });

    for (const { element, rect } of boxes) {
      if (rect.width === 0 || rect.height === 0) continue;
      const label =
        element.getAttribute("aria-label") ||
        element.textContent?.trim().slice(0, 48) ||
        element.tagName.toLowerCase();
      if (opts.mobile && (rect.width + 0.5 < 44 || rect.height + 0.5 < 44)) {
        issues.push({
          rule: "hit-area",
          detail: `${label} is ${Math.round(rect.width)}x${Math.round(rect.height)} CSS px`,
        });
      }
      const clippedHorizontally =
        rect.right < -1 ||
        rect.left > viewportWidth + 1 ||
        rect.left < -1 ||
        rect.right > viewportWidth + 1;
      const fullyAbove = rect.bottom < -1;
      const fullyBelow = rect.top > viewportHeight + 1;
      const inHorizontalScroller = Boolean(
        element.closest(".sj-archive__chips, [data-horizontal-scroll]"),
      );
      if (
        clippedHorizontally &&
        !fullyAbove &&
        !fullyBelow &&
        !inHorizontalScroller
      ) {
        issues.push({
          rule: "clipped",
          detail: `${label} is clipped outside the viewport (${Math.round(rect.left)}-${Math.round(rect.right)} of ${viewportWidth})`,
        });
      }
    }

    for (let i = 0; i < boxes.length; i += 1) {
      for (let j = i + 1; j < boxes.length; j += 1) {
        const a = boxes[i]!;
        const b = boxes[j]!;
        if (a.element.contains(b.element) || b.element.contains(a.element)) {
          continue;
        }
        const overlapX =
          Math.min(a.rect.right, b.rect.right) - Math.max(a.rect.left, b.rect.left);
        const overlapY =
          Math.min(a.rect.bottom, b.rect.bottom) - Math.max(a.rect.top, b.rect.top);
        const contained =
          (a.rect.left <= b.rect.left + 1 &&
            a.rect.right >= b.rect.right - 1 &&
            a.rect.top <= b.rect.top + 1 &&
            a.rect.bottom >= b.rect.bottom - 1) ||
          (b.rect.left <= a.rect.left + 1 &&
            b.rect.right >= a.rect.right - 1 &&
            b.rect.top <= a.rect.top + 1 &&
            b.rect.bottom >= a.rect.bottom - 1);
        if (!contained && overlapX > 2 && overlapY > 2) {
          const aLabel =
            a.element.getAttribute("aria-label") ||
            a.element.textContent?.trim().slice(0, 32) ||
            a.element.tagName;
          const bLabel =
            b.element.getAttribute("aria-label") ||
            b.element.textContent?.trim().slice(0, 32) ||
            b.element.tagName;
          issues.push({
            rule: "overlap",
            detail: `${aLabel} overlaps ${bLabel} by ${Math.round(overlapX)}x${Math.round(overlapY)}`,
          });
        }
      }
    }

    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const seen = new Set<Element>();
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const text = node.textContent?.replace(/\s+/g, " ").trim() ?? "";
      if (!text) continue;
      const parent = node.parentElement;
      if (!parent || seen.has(parent) || skip(parent)) continue;
      seen.add(parent);
      const size = Number.parseFloat(getComputedStyle(parent).fontSize);
      if (Number.isFinite(size) && size + 0.05 < 12) {
        issues.push({
          rule: "text-size",
          detail: `"${text.slice(0, 40)}" is ${size}px`,
        });
      }
    }

    return issues;
  }, options);
}

export async function assertReleaseGuidelines(
  page: Page,
  screenName: string,
  options: { mobile: boolean },
): Promise<void> {
  const issues = await collectGuidelineIssues(page, options);
  if (issues.length === 0) return;
  throw new Error(
    `${screenName} failed release guidelines:\n${issues
      .map((issue) => `- ${issue.rule}: ${issue.detail}`)
      .join("\n")}`,
  );
}
