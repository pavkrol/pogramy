import { Trans, useLingui } from "@lingui/react/macro";
import { Minus, Plus } from "lucide-react";
import { useState } from "react";
import Cropper, { type Area } from "react-easy-crop";

import { SheetDialog } from "@/shared/components/sheet-dialog";
import { Button } from "@/shared/ui/button";
import { Slider } from "@/shared/ui/slider";

const MIN_ZOOM = 1;
const MAX_ZOOM = 3;
const ZOOM_STEP = 0.25;
// The server makes 512 px; a little more keeps it sharp.
const OUTPUT_SIZE = 1024;

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("The image could not be read"));
    image.src = src;
  });

// The chosen square only, as a JPEG; the server checks and resizes it again (SR-API-12).
const cropToBlob = async (src: string, area: Area) => {
  const image = await loadImage(src);
  const size = Math.min(OUTPUT_SIZE, area.width);
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  canvas
    .getContext("2d")
    ?.drawImage(image, area.x, area.y, area.width, area.height, 0, 0, size, size);
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("The crop failed"))),
      "image/jpeg",
      0.9,
    );
  });
};

interface PhotoCropSheetProps {
  src: string;
  isSaving: boolean;
  onSave: (photo: Blob) => void;
  onClose: () => void;
}

// PRO-05: the photo moves under a round frame and zooms with fingers, the wheel or the slider.
export const PhotoCropSheet = ({ src, isSaving, onSave, onClose }: PhotoCropSheetProps) => {
  const { t } = useLingui();
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(MIN_ZOOM);
  const [area, setArea] = useState<Area>();
  const changeZoom = (next: number) => setZoom(Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, next)));

  const save = async () => {
    if (area) {
      onSave(await cropToBlob(src, area));
    }
  };

  return (
    <SheetDialog
      open
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
      title={t`Kadruj zdjęcie`}
    >
      <div className="flex flex-col gap-6">
        <div className="relative mx-auto aspect-square w-full max-w-100 overflow-hidden rounded-lg bg-foreground">
          <Cropper
            image={src}
            crop={crop}
            zoom={zoom}
            minZoom={MIN_ZOOM}
            maxZoom={MAX_ZOOM}
            aspect={1}
            cropShape="round"
            showGrid={false}
            objectFit="cover"
            onCropChange={setCrop}
            onZoomChange={setZoom}
            onCropComplete={(_area, pixels) => setArea(pixels)}
            classes={{ cropAreaClassName: "border-2! border-white/85! text-black/60!" }}
          />
        </div>
        <div className="flex items-center gap-1 text-muted-foreground">
          <Button
            variant="ghost"
            size="icon"
            aria-label={t`Pomniejsz`}
            onClick={() => changeZoom(zoom - ZOOM_STEP)}
          >
            <Minus className="size-5" aria-hidden />
          </Button>
          <Slider
            label={t`Powiększenie`}
            value={zoom}
            min={MIN_ZOOM}
            max={MAX_ZOOM}
            onValueChange={changeZoom}
          />
          <Button
            variant="ghost"
            size="icon"
            aria-label={t`Powiększ`}
            onClick={() => changeZoom(zoom + ZOOM_STEP)}
          >
            <Plus className="size-5" aria-hidden />
          </Button>
        </div>
        <Button size="lg" disabled={!area || isSaving} onClick={() => void save()}>
          <Trans>Zapisz zdjęcie</Trans>
        </Button>
      </div>
    </SheetDialog>
  );
};
