"use client";

import { useCallback, useState, useSyncExternalStore } from "react";

import { canUseWebGL, resolveLivingGardenTier } from "@/features/garden/canUseWebGL";
import { GardenErrorBoundary } from "@/features/garden/GardenErrorBoundary";
import { LivingSakuraScene } from "@/features/garden/living-sakura/LivingSakuraScene";
import { ensurePendingTreeSeed } from "@/features/garden/pendingTreeSeed";
import { WelcomeSeedFallback } from "./WelcomeSeedFallback";

/**
 * Welcome-stage living sakura — same body language as product home.
 * First-open seed (0 journals): cherished cherry stone, not a mid-life preview.
 * Non-interactive; demotes living → crafted seed mark on failure. No illustrated tree.
 *
 * Hydration-safe: server + first client paint render the crafted seed mark;
 * WebGL mounts after mount so canUseWebGL never mismatches SSR.
 */
const WELCOME_JOURNAL_COUNT = 0;

function subscribeNoop() {
  return () => undefined;
}

function clientMounted() {
  return true;
}

function serverMounted() {
  return false;
}

export function WelcomeLivingCompanion() {
  const mounted = useSyncExternalStore(
    subscribeNoop,
    clientMounted,
    serverMounted,
  );
  const [livingFailed, setLivingFailed] = useState(false);
  const rootSeed = mounted ? ensurePendingTreeSeed() : undefined;

  const onLivingError = useCallback(() => {
    setLivingFailed(true);
  }, []);

  const onContextLost = useCallback(() => {
    setLivingFailed(true);
  }, []);

  // Stable SSR shell — crafted seed mark, never an empty glow.
  if (!mounted || !rootSeed) {
    return <WelcomeSeedFallback reason="pending" />;
  }

  const webglAvailable = canUseWebGL();
  const tier = resolveLivingGardenTier({
    preferLiving: true,
    webglAvailable,
    livingFailed,
  });

  if (tier === "seed") {
    return <WelcomeSeedFallback reason="seed" />;
  }

  return (
    <div
      className="sj-welcome__garden-mount"
      aria-hidden="true"
      data-welcome-garden="living"
      data-living-product-garden
    >
      <GardenErrorBoundary
        fallback={<WelcomeSeedFallback reason="seed" />}
        onError={onLivingError}
      >
        <LivingSakuraScene
          journalCount={WELCOME_JOURNAL_COUNT}
          newestGrowthUnits={2}
          rootSeed={rootSeed}
          interactive={false}
          welcomeStage
          onContextLost={onContextLost}
        />
      </GardenErrorBoundary>
    </div>
  );
}
