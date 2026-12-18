import { useState } from "react";

type LoadState = "loading" | "loaded" | "failed";

// The state belongs to one src, so a new src starts loading again.
export const useImageLoad = (src: string | null | undefined) => {
  const [state, setState] = useState<{ src: typeof src; value: LoadState }>({
    src,
    value: "loading",
  });
  const value = state.src === src ? state.value : "loading";
  return {
    isLoaded: value === "loaded",
    hasFailed: value === "failed",
    // An image from the browser cache is complete before the first paint, so it gets no placeholder.
    ref: (image: HTMLImageElement | null) => {
      if (image?.complete && image.naturalWidth > 0 && value === "loading") {
        setState({ src, value: "loaded" });
      }
    },
    onLoad: () => setState({ src, value: "loaded" }),
    onError: () => setState({ src, value: "failed" }),
  };
};
