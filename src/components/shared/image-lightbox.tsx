"use client";

import Lightbox from "yet-another-react-lightbox";
import Counter from "yet-another-react-lightbox/plugins/counter";
import Download from "yet-another-react-lightbox/plugins/download";
import Zoom from "yet-another-react-lightbox/plugins/zoom";
import "yet-another-react-lightbox/styles.css";
import "yet-another-react-lightbox/plugins/counter.css";

export type ImageLightboxSlide = {
  src: string;
  alt?: string;
};

/** Shared image viewer — zoom, pan, download, keyboard nav. */
export function ImageLightbox({
  open,
  index = 0,
  slides,
  onClose,
  onIndexChange,
}: {
  open: boolean;
  index?: number;
  slides: ImageLightboxSlide[];
  onClose: () => void;
  onIndexChange?: (index: number) => void;
}) {
  return (
    <Lightbox
      open={open}
      close={onClose}
      index={index}
      slides={slides.map((s) => ({
        ...s,
        download: s.src,
      }))}
      plugins={[Zoom, Counter, Download]}
      controller={{ closeOnBackdropClick: true }}
      zoom={{
        maxZoomPixelRatio: 4,
        scrollToZoom: true,
        doubleClickDelay: 300,
      }}
      carousel={{ finite: slides.length <= 1 }}
      styles={{
        container: { backgroundColor: "rgba(12, 28, 20, 0.92)" },
        navigationPrev: { color: "#b6ffd0" },
        navigationNext: { color: "#b6ffd0" },
        button: { filter: "none", color: "#eaf7f0" },
        icon: { color: "#eaf7f0" },
      }}
      on={{
        view: ({ index: i }) => onIndexChange?.(i),
      }}
      render={{
        buttonPrev: slides.length <= 1 ? () => null : undefined,
        buttonNext: slides.length <= 1 ? () => null : undefined,
      }}
    />
  );
}
