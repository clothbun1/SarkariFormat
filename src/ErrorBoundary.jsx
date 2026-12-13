import { Component } from "react";

const CHUNK_RELOAD_KEY = "sf_chunk_reload";
const CHUNK_RELOAD_COOLDOWN_MS = 10000;

export function tryChunkReload() {
  try {
    const lastReload = sessionStorage.getItem(CHUNK_RELOAD_KEY);
    const now = Date.now();
    // Guard against infinite reload loops when offline
    if (!lastReload || now - Number(lastReload) > CHUNK_RELOAD_COOLDOWN_MS) {
      sessionStorage.setItem(CHUNK_RELOAD_KEY, String(now));
      window.location.reload();
      return true;
    }
  } catch {
    // Ignore storage errors and leave fallback UI visible
  }
  return false;
}

function isChunkLoadError(error) {
  if (!error) return false;
  if (error.name === "ChunkLoadError") return true;
  const msg = String(error.message || "").toLowerCase();
  return (
    msg.includes("failed to fetch dynamically imported module") ||
    msg.includes("error loading dynamically imported module") ||
    msg.includes("loading chunk") ||
    msg.includes("loading css chunk") ||
    msg.includes("importing a module script failed")
  );
}

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, isOfflineChunkError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      isOfflineChunkError: isChunkLoadError(error),
      error,
    };
  }

  componentDidCatch(error) {
    if (isChunkLoadError(error)) {
      tryChunkReload();
    }
  }

  render() {
    if (this.state.hasError) {
      const errorMessage = this.state.error?.message;
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#FAF8F5] px-4 text-stone-900">
          <div className="w-full max-w-md rounded-xl border border-stone-200 bg-white p-6 text-center">
            <h1 className="font-display text-lg font-bold text-stone-900">
              {this.state.isOfflineChunkError
                ? "New Update Available or Offline"
                : "Something went wrong"}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-stone-600">
              {this.state.isOfflineChunkError
                ? "A newer version of SarkariFormat was deployed or your connection dropped before this tool finished loading."
                : "An unexpected error occurred while rendering this page."}
            </p>
            {errorMessage && (
              <pre className="mt-3 max-h-32 overflow-auto rounded-lg border border-stone-200 bg-[#FAF8F5] px-3 py-2 text-left font-mono text-xs break-words whitespace-pre-wrap text-rose-700">
                {errorMessage}
              </pre>
            )}
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 inline-flex cursor-pointer items-center justify-center rounded-lg bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-rose-700"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
