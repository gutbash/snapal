"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Flashlight, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { decodeIdBarcode, LIVE_TILT_ANGLES } from "@/lib/id-barcode";
import type { IdBarcodeData } from "@/lib/aamva";

/**
 * Full-screen live camera view that watches for the barcode on the back of a
 * license or ID and finishes by itself as soon as it reads one. Frames are
 * decoded on this device and never leave it.
 */
export function BarcodeScanner({
  onResult,
  onClose,
  onUsePhoto,
}: {
  onResult: (data: IdBarcodeData) => void;
  onClose: () => void;
  onUsePhoto: () => void;
}) {
  const t = useTranslations("Apply.scan");
  const videoRef = useRef<HTMLVideoElement>(null);
  const trackRef = useRef<MediaStreamTrack | null>(null);
  const onResultRef = useRef(onResult);
  const [cameraFailed, setCameraFailed] = useState(false);
  const [torchAvailable, setTorchAvailable] = useState(false);
  const [torchOn, setTorchOn] = useState(false);

  useEffect(() => {
    onResultRef.current = onResult;
  }, [onResult]);

  useEffect(() => {
    let stopped = false;
    let stream: MediaStream | null = null;

    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } },
        });
        const video = videoRef.current;
        if (stopped || !video) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        video.srcObject = stream;
        await video.play();

        const track = stream.getVideoTracks()[0];
        trackRef.current = track;
        setTorchAvailable("torch" in (track.getCapabilities?.() ?? {}));

        for (let frame = 0; !stopped; frame++) {
          if (video.readyState >= 2 && video.videoWidth > 0) {
            const angle = LIVE_TILT_ANGLES[frame % LIVE_TILT_ANGLES.length];
            const data = await decodeIdBarcode(video, video.videoWidth, video.videoHeight, angle);
            if (stopped) return;
            if (data) {
              navigator.vibrate?.(80);
              onResultRef.current(data);
              return;
            }
          }
          await new Promise((resolve) => setTimeout(resolve, 100));
        }
      } catch {
        if (!stopped) setCameraFailed(true);
      }
    })();

    return () => {
      stopped = true;
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const toggleTorch = async () => {
    try {
      await trackRef.current?.applyConstraints({ advanced: [{ torch: !torchOn } as MediaTrackConstraintSet] });
      setTorchOn(!torchOn);
    } catch {
      setTorchAvailable(false);
    }
  };

  return (
    <div role="dialog" aria-modal="true" aria-label={t("button")} className="fixed inset-0 z-50 bg-black text-white flex flex-col">
      <div className="relative flex-1 overflow-hidden">
        <video ref={videoRef} playsInline muted className="absolute inset-0 w-full h-full object-cover" />
        {!cameraFailed && (
          <div className="absolute inset-0 flex items-center justify-center p-5 pointer-events-none">
            <div className="w-full max-w-md aspect-[3/1] rounded-xl border-4 border-white/90 shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]" />
          </div>
        )}
        <div className="absolute top-0 inset-x-0 flex justify-between p-3">
          <Button type="button" variant="ghost" size="icon" className="size-11 text-white bg-black/40 hover:bg-black/60 hover:text-white rounded-full" onClick={onClose} aria-label={t("cancel")}>
            <X className="w-6 h-6" aria-hidden="true" />
          </Button>
          {torchAvailable && (
            <Button type="button" variant="ghost" size="icon" className={`size-11 rounded-full hover:text-white ${torchOn ? "bg-white text-black hover:bg-white/80 hover:text-black" : "text-white bg-black/40 hover:bg-black/60"}`} onClick={toggleTorch} aria-label={t("light")} aria-pressed={torchOn}>
              <Flashlight className="w-6 h-6" aria-hidden="true" />
            </Button>
          )}
        </div>
      </div>
      <div className="p-5 space-y-4 bg-black">
        <p className="text-center text-lg font-medium" role="status">
          {cameraFailed ? t("cameraError") : t("hint")}
        </p>
        <div className="flex gap-3">
          <Button type="button" variant="outline" className="flex-1 h-12 bg-transparent text-white border-white/60 hover:bg-white/10 hover:text-white" onClick={onClose}>
            {t("cancel")}
          </Button>
          <Button type="button" className="flex-1 h-12 bg-white text-black hover:bg-white/90" onClick={onUsePhoto}>
            {t("usePhoto")}
          </Button>
        </div>
      </div>
    </div>
  );
}
