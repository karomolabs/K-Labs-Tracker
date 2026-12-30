import React, { useEffect, useRef, useState } from 'react';
import { Camera, ImagePlus, Trash2 } from 'lucide-react';
import { ModalSheet } from './ui/Primitives';

interface Props {
  open: boolean;
  currentAvatar: string | null;
  fallbackLetter: string;
  onSave: (dataUrl: string | null) => void;
  onClose: () => void;
}

export function ProfileAvatarModal({
  open,
  currentAvatar,
  fallbackLetter,
  onSave,
  onClose,
}: Props) {
  const [rawSrc, setRawSrc] = useState<string | null>(currentAvatar);
  const [zoom, setZoom] = useState(1);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [error, setError] = useState('');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const galleryRef = useRef<HTMLInputElement | null>(null);
  const cameraRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setRawSrc(currentAvatar);
      setZoom(1);
      setOffsetX(0);
      setOffsetY(0);
      setError('');
    }
  }, [open, currentAvatar]);

  // Draw live circular crop preview onto canvas
  useEffect(() => {
    if (!open || !rawSrc || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = new Image();
    img.onload = () => {
      const size = canvas.width;
      ctx.clearRect(0, 0, size, size);
      ctx.save();
      ctx.beginPath();
      ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
      ctx.clip();

      const scale = Math.max(size / img.width, size / img.height) * zoom;
      const drawW = img.width * scale;
      const drawH = img.height * scale;
      const x = (size - drawW) / 2 + (offsetX / 100) * size * 0.4;
      const y = (size - drawH) / 2 + (offsetY / 100) * size * 0.4;
      ctx.drawImage(img, x, y, drawW, drawH);
      ctx.restore();
    };
    img.onerror = () => setError('Could not load that image. Please choose a JPG, PNG, or WebP picture.');
    img.src = rawSrc;
  }, [open, rawSrc, zoom, offsetX, offsetY]);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file.');
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      setError('Please choose an image smaller than 6 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setRawSrc(reader.result);
        setZoom(1);
        setOffsetX(0);
        setOffsetY(0);
        setError('');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleConfirm = () => {
    if (!rawSrc) {
      onSave(null);
      onClose();
      return;
    }
    if (!canvasRef.current) return;
    const cropped = canvasRef.current.toDataURL('image/jpeg', 0.82);
    onSave(cropped);
    onClose();
  };

  return (
    <ModalSheet
      open={open}
      title="Profile Picture"
      subtitle="Take a photo or choose from your gallery, adjust the circle crop, and save."
      onClose={onClose}
      maxWidth="max-w-md"
    >
      <div className="space-y-5">
        <div className="flex justify-center">
          <div className="w-48 h-48 rounded-full border-2 border-[#D4A017]/60 bg-[#0B6B3A]/30 flex items-center justify-center overflow-hidden shadow-xl">
            {rawSrc ? (
              <canvas ref={canvasRef} width={256} height={256} className="w-full h-full" />
            ) : (
              <span className="font-display text-6xl font-bold text-[#E5BC4F]">
                {fallbackLetter}
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => cameraRef.current?.click()}
            className="min-h-[44px] px-3 rounded-xl bg-[#0B6B3A]/35 border border-[#1FA34A]/45 text-xs font-medium text-white flex items-center justify-center gap-2 cursor-pointer"
          >
            <Camera className="w-4 h-4 text-[#D4A017]" /> Take Photo
          </button>
          <button
            type="button"
            onClick={() => galleryRef.current?.click()}
            className="min-h-[44px] px-3 rounded-xl border border-white/15 text-xs font-medium text-[#FFF3E6] flex items-center justify-center gap-2 cursor-pointer"
          >
            <ImagePlus className="w-4 h-4 text-[#E5BC4F]" /> Gallery
          </button>
          <input ref={cameraRef} type="file" accept="image/*" capture="user" onChange={handleFile} className="hidden" />
          <input ref={galleryRef} type="file" accept="image/*" onChange={handleFile} className="hidden" />
        </div>

        {rawSrc && (
          <div className="space-y-3 p-3.5 rounded-xl bg-[#050505] border border-white/10">
            <label className="block text-xs text-[#FFF3E6]/75">
              Zoom ({zoom.toFixed(1)}×)
              <input
                type="range"
                min="1"
                max="3"
                step="0.05"
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                className="w-full mt-1 accent-[#1FA34A]"
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-xs text-[#FFF3E6]/75">
                Left / Right
                <input
                  type="range"
                  min="-100"
                  max="100"
                  value={offsetX}
                  onChange={(e) => setOffsetX(Number(e.target.value))}
                  className="w-full mt-1 accent-[#D4A017]"
                />
              </label>
              <label className="block text-xs text-[#FFF3E6]/75">
                Up / Down
                <input
                  type="range"
                  min="-100"
                  max="100"
                  value={offsetY}
                  onChange={(e) => setOffsetY(Number(e.target.value))}
                  className="w-full mt-1 accent-[#D4A017]"
                />
              </label>
            </div>
          </div>
        )}

        {error && <p className="text-xs text-rose-300">{error}</p>}

        <div className="flex items-center justify-between gap-2 pt-2">
          {rawSrc ? (
            <button
              type="button"
              onClick={() => setRawSrc(null)}
              className="min-h-[42px] px-3 rounded-xl text-xs text-rose-300 hover:bg-rose-500/10 flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" /> Remove
            </button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] px-4 rounded-xl border border-white/15 text-xs text-[#FFF3E6]/80 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              className="min-h-[42px] px-5 rounded-xl gold-cta text-xs font-semibold cursor-pointer"
            >
              Save Picture
            </button>
          </div>
        </div>
      </div>
    </ModalSheet>
  );
}
