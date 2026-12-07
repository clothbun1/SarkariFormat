import { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle, Camera, RefreshCw, X } from "lucide-react";

/**
 * 100% Client-Side Live Camera Framing Guide Modal (NTA/SSC/UPSC 80% face oval).
 * Stops all hardware tracks cleanly upon capture, close, or unmount.
 */
export default function CameraCaptureModal({ isOpen, onClose, onCapture }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const [status, setStatus] = useState("idle"); // "idle" | "starting" | "ready" | "error"
  const [errorMessage, setErrorMessage] = useState("");
  const [videoDims, setVideoDims] = useState({ width: 0, height: 0 });

  const stopTracks = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // Ignore track stop errors
        }
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const startCamera = useCallback(async () => {
    stopTracks();
    setStatus("starting");
    setErrorMessage("");

    if (!navigator?.mediaDevices?.getUserMedia) {
      setStatus("error");
      setErrorMessage(
        "Camera access is not supported in this browser or context. Please use HTTPS/localhost or upload an image file instead."
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      streamRef.current = stream;
      const video = videoRef.current;
      if (video) {
        video.srcObject = stream;
        await video.play();
        setVideoDims({
          width: video.videoWidth || 1280,
          height: video.videoHeight || 720,
        });
      }
      setStatus("ready");
    } catch (err) {
      stopTracks();
      setStatus("error");
      if (err?.name === "NotAllowedError" || err?.name === "PermissionDeniedError") {
        setErrorMessage(
          "Camera permission was denied. Please allow camera access in your browser site settings and click Retry, or close to choose a photo file."
        );
      } else if (err?.name === "NotFoundError" || err?.name === "DevicesNotFoundError") {
        setErrorMessage(
          "No webcam or front camera was detected on this device. Please connect a camera or choose an existing photo file."
        );
      } else {
        setErrorMessage(
          err?.message ||
            "Unable to start camera stream. Please check device permissions or choose a photo file."
        );
      }
    }
  }, [stopTracks]);

  useEffect(() => {
    if (!isOpen) {
      stopTracks();
      setStatus("idle");
      return;
    }

    startCamera();
    return () => {
      stopTracks();
    };
  }, [isOpen, startCamera, stopTracks]);

  const handleClose = () => {
    stopTracks();
    onClose();
  };

  const handleCaptureFrame = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) {
      setErrorMessage("Video frame is not ready yet. Please wait a moment.");
      return;
    }

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      (blob) => {
        stopTracks();
        if (!blob) {
          setErrorMessage("Failed to capture frame. Please try again.");
          return;
        }
        const file = new File([blob], "camera-capture.jpg", {
          type: "image/jpeg",
        });
        onCapture(file);
        onClose();
      },
      "image/jpeg",
      0.95
    );
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="camera-guide-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-xs sm:p-6"
    >
      <div className="w-full max-w-2xl overflow-hidden rounded-3xl border border-slate-700 bg-slate-900 text-white shadow-2xl">
        {/* Header Prompt */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 px-5 py-4">
          <div className="space-y-1">
            <h2
              id="camera-guide-title"
              className="flex items-center gap-2 font-display text-base font-bold text-white sm:text-lg"
            >
              <Camera className="h-5 w-5 text-emerald-400" aria-hidden="true" />
              <span>Live Exam Photo Framing Guide</span>
            </h2>
            <p className="text-xs font-medium text-emerald-300">
              Position face &amp; both ears within the oval (80% coverage required by NTA/SSC/UPSC)
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close camera modal"
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Live Video + SVG Visual Overlay */}
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-black sm:aspect-video">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            onLoadedMetadata={(e) => {
              const v = e.currentTarget;
              if (v.videoWidth && v.videoHeight) {
                setVideoDims({ width: v.videoWidth, height: v.videoHeight });
              }
            }}
            className="h-full w-full object-cover"
          />

          {/* Interactive SVG Framing Overlay */}
          <svg
            aria-hidden="true"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            {/* Outer subtle dim mask leaving center oval clear */}
            <defs>
              <mask id="face-oval-cutout">
                <rect x="0" y="0" width="100" height="100" fill="white" />
                <ellipse cx="50" cy="46" rx="30" ry="37.5" fill="black" />
              </mask>
            </defs>
            <rect
              x="0"
              y="0"
              width="100"
              height="100"
              fill="rgba(2, 6, 23, 0.42)"
              mask="url(#face-oval-cutout)"
            />

            {/* Dashed neon emerald 80% face oval (width ~60%, height ~75%) */}
            <ellipse
              cx="50"
              cy="46"
              rx="30"
              ry="37.5"
              fill="none"
              stroke="#34d399"
              strokeWidth="0.9"
              strokeDasharray="2.5 1.8"
            />

            {/* Horizontal Eye Level guide marker */}
            <line
              x1="15"
              y1="40"
              x2="85"
              y2="40"
              stroke="#38bdf8"
              strokeWidth="0.45"
              strokeDasharray="2 2"
            />

            {/* Horizontal Shoulder Baseline marker */}
            <line
              x1="10"
              y1="82"
              x2="90"
              y2="82"
              stroke="#fbbf24"
              strokeWidth="0.5"
              strokeDasharray="2.5 2"
            />
          </svg>

          {/* Readable Guide Pill Labels */}
          <div className="pointer-events-none absolute inset-x-0 top-[37%] flex justify-between px-3">
            <span className="rounded-md bg-slate-950/75 px-2 py-0.5 text-[10px] font-bold tracking-wide text-sky-300 uppercase ring-1 ring-sky-400/40">
              Eye Level
            </span>
          </div>
          <div className="pointer-events-none absolute inset-x-0 bottom-[13%] flex justify-between px-3">
            <span className="rounded-md bg-slate-950/75 px-2 py-0.5 text-[10px] font-bold tracking-wide text-amber-300 uppercase ring-1 ring-amber-400/40">
              Shoulder Baseline
            </span>
          </div>

          {status === "starting" && (
            <div className="absolute inset-0 flex items-center justify-center bg-slate-950/70 text-xs font-semibold text-slate-200">
              Starting camera feed locally...
            </div>
          )}

          {status === "error" && (
            <div
              role="alert"
              className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-950/92 p-6 text-center"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-500/20 text-amber-300">
                <AlertTriangle className="h-6 w-6" aria-hidden="true" />
              </div>
              <p className="max-w-md text-xs leading-relaxed font-medium text-slate-200 sm:text-sm">
                {errorMessage}
              </p>
              <button
                type="button"
                onClick={startCamera}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 px-4 py-2 text-xs font-semibold text-white ring-1 ring-slate-600 hover:bg-slate-700"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Retry Camera</span>
              </button>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 px-5 py-3.5">
          <p className="text-[11px] text-slate-400">
            100% local webcam capture •{" "}
            {videoDims.width > 0
              ? `Native stream ${videoDims.width}×${videoDims.height} px`
              : "Stand in front of a plain white/light wall"}
          </p>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleClose}
              className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={status !== "ready"}
              onClick={handleCaptureFrame}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2 text-xs font-bold text-slate-950 shadow-lg shadow-emerald-500/25 hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Camera className="h-4 w-4" aria-hidden="true" />
              <span>Capture Frame</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
