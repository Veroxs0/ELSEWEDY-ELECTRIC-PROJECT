import { lazy, Suspense, useCallback, useState } from "react";
import { loadAuthViewer } from "./viewerLoaders";

const AuthTransformerCanvas = lazy(loadAuthViewer);

function AuthTransformerVisual({ variant }) {
  const [ready, setReady] = useState(false);
  const onReady = useCallback((value) => setReady(value), []);
  return (
    <div className={`login-transformer model-preview${ready ? " is-ready" : ""}`}>
      <img className="model-preview-poster" src={`/models/auth-${variant}.webp`} alt="Transformer preview" />
      <Suspense fallback={null}>
        <AuthTransformerCanvas variant={variant} onReady={onReady} />
      </Suspense>
    </div>
  );
}

export default AuthTransformerVisual;
