"use client";

import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useState,
  useSyncExternalStore,
} from "react";

import { canUseWebGL, resolveLivingGardenTier } from "@/features/garden/canUseWebGL";
import { GardenErrorBoundary } from "@/features/garden/GardenErrorBoundary";
import { ensurePendingTreeSeed } from "@/features/garden/pendingTreeSeed";

/**
 * Welcome-stage living sakura — same body language as product home.
 * First-open seed (0 journals): cherished cherry stone, not a mid-life preview.
 * Non-interactive; demotes living → soft void on failure. No illustrated tree.
 *
 * Hydration-safe: server + first client paint render a stable shell only;
 * WebGL mounts after idle / first paint, and only when WebGL is available
 * and the visitor has not requested reduced motion.
 */
const WELCOME_JOURNAL_COUNT = 0;

const LivingSakuraScene = lazy(() =>
  import("@/features/garden/living-sakura/LivingSakuraScene").then((module) => ({
    default: module.LivingSakuraScene,
  })),
);

function WelcomeGardenVoid({ reason }: { reason: "pending" | "seed" }) {
  return (
    <div
      className="sj-welcome__garden-fallback"
      aria-hidden="true"
      data-welcome-garden={reason}
    />
  );
}

function subscribeNoop() {
  return () => undefined;
}

function clientMounted() {
  return true;
}

function serverMounted() {
  return false;
}

function subscribeReducedMotion(onStoreChange: () => void) {
  const media = window.matchMedia("(prefers-reduced-motion: reduce)");
  media.addEventListener("change", onStoreChange);
  return () => media.removeEventListener("change", onStoreChange);
}

function clientPrefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function serverPrefersReducedMotion() {
  return false;
}

function subscribeWebGL() {
  return () => undefined;
}

function clientWebGL() {
  return canUseWebGL();
}

function serverWebGL() {
  return false;
}

function scheduleAfterIdle(onIdle: () => void): () => void {
  let idleId = 0;
  let timeoutId = 0;
  let rafId = 0;
  const run = () => onIdle();

  rafId = window.requestAnimationFrame(() => {
    if (typeof window.requestIdleCallback === "function") {
      idleId = window.requestIdleCallback(run, { timeout: 1200 });
      return;
    }
    timeoutId = window.setTimeout(run, 1);
  });

  return () => {
    window.cancelAnimationFrame(rafId);
    if (idleId && typeof window.cancelIdleCallback === "function") {
      window.cancelIdleCallback(idleId);
    }
    if (timeoutId) window.clearTimeout(timeoutId);
  };
}

export function WelcomeLivingCompanion() {
  const mounted = useSyncExternalStore(
    subscribeNoop,
    clientMounted,
    serverMounted,
  );
  const prefersReducedMotion = useSyncExternalStore(
    mounted ? subscribeReducedMotion : subscribeNoop,
    mounted ? clientPrefersReducedMotion : serverPrefersReducedMotion,
    serverPrefersReducedMotion,
  );
  const webglAvailable = useSyncExternalStore(
    subscribeWebGL,
    mounted ? clientWebGL : serverWebGL,
    serverWebGL,
  );
  const [livingFailed, setLivingFailed] = useState(false);
  const [idleReady, setIdleReady] = useState(false);
  const rootSeed = mounted ? ensurePendingTreeSeed() : undefined;

  useEffect(() => {
    if (!mounted) return;
    return scheduleAfterIdle(() => setIdleReady(true));
  }, [mounted]);

  const onLivingError = useCallback(() => {
    setLivingFailed(true);
  }, []);

  const onContextLost = useCallback(() => {
    setLivingFailed(true);
  }, []);

  // Stable SSR shell — no window / WebGL branching until after hydrate.
  if (!mounted || !rootSeed || !idleReady) {
    return <WelcomeGardenVoid reason="pending" />;
  }

  if (prefersReducedMotion) {
    return <WelcomeGardenVoid reason="seed" />;
  }

  const tier = resolveLivingGardenTier({
    preferLiving: true,
    webglAvailable,
    livingFailed,
  });

  if (tier === "seed") {
    return <WelcomeGardenVoid reason="seed" />;
  }

  return (
    <div
      className="sj-welcome__garden-mount"
      aria-hidden="true"
      data-welcome-garden="living"
      data-living-product-garden
    >
      <GardenErrorBoundary
        fallback={<WelcomeGardenVoid reason="seed" />}
        onError={onLivingError}
      >
        <Suspense fallback={<WelcomeGardenVoid reason="pending" />}>
          <LivingSakuraScene
            journalCount={WELCOME_JOURNAL_COUNT}
            newestGrowthUnits={2}
            rootSeed={rootSeed}
            interactive={false}
            reducedMotion={prefersReducedMotion}
            onContextLost={onContextLost}
          />
        </Suspense>
      </GardenErrorBoundary>
    </div>
  );
}
