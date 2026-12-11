// Skan kodu ISBN aparatem telefonu (BarcodeDetector). Gdzie API nie istnieje, przycisk się nie pokazuje.
import { useEffect, useRef, useState } from "react";

type Detector = { detect: (v: HTMLVideoElement) => Promise<{ rawValue: string }[]> };

export function Scanner({ onCode, onClose }: { onCode: (code: string) => void; onClose: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    let stream: MediaStream | null = null;
    let timer: ReturnType<typeof setInterval> | undefined;
    let done = false;
    (async () => {
      try {
        const Ctor = (window as unknown as { BarcodeDetector: new (o: object) => Detector }).BarcodeDetector;
        const det = new Ctor({ formats: ["ean_13", "ean_8", "upc_a"] });
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        if (!video.current) return;
        video.current.srcObject = stream;
        await video.current.play();
        timer = setInterval(async () => {
          if (done || !video.current) return;
          try {
            const codes = await det.detect(video.current);
            const c = codes.find((x) => /^97[89]\d{10}$/.test(x.rawValue)) ?? codes[0];
            if (c) {
              done = true;
              onCode(c.rawValue);
            }
          } catch {
            /* klatka nieczytelna */
          }
        }, 300);
      } catch {
        setErr("Brak dostępu do aparatu. Wpisz ISBN ręcznie.");
      }
    })();
    return () => {
      clearInterval(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [onCode]);

  return (
    <div className="scanner">
      {err ? <p>{err}</p> : <video ref={video} playsInline muted />}
      <p className="muted">Skieruj aparat na kod kreskowy z tyłu książki.</p>
      <button className="ghost" onClick={onClose}>
        Anuluj skanowanie
      </button>
    </div>
  );
}
