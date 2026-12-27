import { lazy, Suspense, useCallback, useState } from "react";
import { loadHeroViewer } from "./viewerLoaders";

const TransformerHeroViewer = lazy(loadHeroViewer);

export default function HeroTransformerVisual({ dry = false, active = true }) {
  const [ready, setReady] = useState(false);
  const onReady = useCallback((value) => setReady(value), []);
  return (
    <div className={`model-preview hero-model-preview${ready ? " is-ready" : ""}`}>
      <img className="model-preview-poster" src={`/models/hero-${dry ? "dry" : "oil"}.webp`}
        alt="Transformer preview" loading={dry ? "eager" : "lazy"} fetchPriority={dry ? "high" : "auto"} />
      {active && <Suspense fallback={null}>
        <TransformerHeroViewer explodable dry={dry} floating onReady={onReady} />
      </Suspense>}
    </div>
  );
}
