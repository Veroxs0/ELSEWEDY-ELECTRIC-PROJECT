let heroPromise;
let authPromise;

export function loadHeroViewer() {
  return heroPromise ??= import("./TransformerHeroViewer");
}

export function loadAuthViewer() {
  return authPromise ??= import("./AuthTransformerCanvas");
}
