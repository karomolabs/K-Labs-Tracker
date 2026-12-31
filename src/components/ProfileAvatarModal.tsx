import React, { useEffect, useRef, useState } from 'react';
import { Camera, ImagePlus, Move, RotateCcw, Trash2 } from 'lucide-react';
import { ModalSheet } from './ui/Primitives';

export interface AvatarSaveResult {
  ok: boolean;
  error?: string;
}

interface Props {
  open: boolean;
  currentAvatar: string | null;
  fallbackLetter: string;
  onSave: (dataUrl: string | null) => Promise<AvatarSaveResult> | AvatarSaveResult;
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
  const [saving, setSaving] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const galleryRef = useRef<HTMLInputElement | null>(null);
  const cameraRef = useRef<HTMLInputElement | null>(null);
  const dragRef = useRef<{ active: boolean; x: number; y: number; startOX: number; startOY: number }>({
    active: false,
    x: 0,
    y: 0,
    startOX: 0,
    startOY: 0,
  });

  useEffect(() => {
    if (open) {
      setRawSrc(currentAvatar);
      setZoom(1);
      setOffsetX(0);
      setOffsetY(0);
      setError('');
      setSaving(false);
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
      const x = (size - drawW) / 2 + (offsetX / 100) * size * 0.45;
      const y = (size - drawH) / 2 + (offsetY / 100) * size * 0.45;
      ctx.drawImage(img, x, y, drawW, drawH);
      ctx.restore();
    };
    img.onerror = () => {
      setError('Could not read that image. Please choose a valid JPG, PNG, or WebP picture.');
    };
    img.src = rawSrc;
  }, [open, rawSrc, zoom, offsetX, offsetY]);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>, source: 'camera' | 'gallery') => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError(`Please select a valid image file from your ${source}.`);
      e.target.value = '';
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      setError('Image is larger than 6 MB. Please pick a smaller photo.');
      e.target.value = '';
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
      } else {
        setError('Unable to load the selected photo. Please try another picture.');
      }
    };
    reader.onerror = () => {
      setError(
        source === 'camera'
          ? 'Camera capture could not be read. Check camera permissions and try again.'
          : 'Failed to read gallery photo. Please pick a different image.'
      );
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!rawSrc) return;
    dragRef.current = {
      active: true,
      x: e.clientX,
      y: e.clientY,
      startOX: offsetX,
      startOY: offsetY,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.x;
    const dy = e.clientY - dragRef.current.y;
    setOffsetX(Math.max(-100, Math.min(100, Math.round(dragRef.current.startOX + dx * 0.9))));
    setOffsetY(Math.max(-100, Math.min(100, Math.round(dragRef.current.startOY + dy * 0.9))));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    dragRef.current.active = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const handleConfirm = async () => {
    setError('');
    setSaving(true);
    try {
      let payload: string | null = null;
      if (rawSrc) {
        if (!canvasRef.current) {
          setError('Image preview is not ready yet. Please wait a second and try again.');
          setSaving(false);
          return;
        }
        payload = canvasRef.current.toDataURL('image/jpeg', 0.8);
      }
      const res = await onSave(payload);
      if (res && !res.ok) {
        setError(res.error || 'Could not save your profile picture on this device.');
        setSaving(false);
        return;
      }
      setSaving(false);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not save your profile picture. Storage may be full.'
      );
      setSaving(false);
    }
  };

  const footer = (
    <div className="flex flex-wrap items-center justify-between gap-2">
      {rawSrc ? (
        <button
          type="button"
          disabled={saving}
          onClick={() => {
            setRawSrc(null);
            setError('');
          }}
          className="min-h-[42px] px-3 rounded-xl text-xs text-rose-300 hover:bg-rose-500/10 flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
        >
          <Trash2 className="w-3.5 h-3.5" /> Remove
        </button>
      ) : (
        <span />
      )}
      <div className="flex items-center gap-2 ml-auto">
        <button
          type="button"
          disabled={saving}
          onClick={onClose}
          className="min-h-[42px] px-4 rounded-xl border border-white/15 text-xs text-[#FFF3E6]/85 hover:bg-white/5 cursor-pointer disabled:opacity-45"
        >
          Cancel
        </button>
        <button
          type="button"
          disabled={saving}
          onClick={handleConfirm}
          className="min-h-[42px] px-5 rounded-xl gold-cta text-xs font-semibold cursor-pointer disabled:opacity-60 whitespace-nowrap"
        >
          {saving ? 'Saving...' : 'Save Picture'}
        </button>
      </div>
    </div>
  );

  return (
    <ModalSheet
      open={open}
      title="Profile Picture"
      subtitle="Take a photo or choose from your gallery, drag or adjust the circle crop, and save."
      onClose={onClose}
      maxWidth="max-w-md"
      footer={footer}
    >
      <div className="space-y-4">
        <div className="flex flex-col items-center gap-2">
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className={`w-36 h-36 sm:w-44 sm:h-44 rounded-full border-2 border-[#D4A017]/65 bg-[#0B6B3A]/30 flex items-center justify-center overflow-hidden shadow-xl touch-none select-none ${
              rawSrc ? 'cursor-grab active:cursor-grabbing' : ''
            }`}
          >
            {rawSrc ? (
              <canvas ref={canvasRef} width={256} height={256} className="w-full h-full pointer-events-none" />
            ) : (
              <span className="font-display text-5xl sm:text-6xl font-bold text-[#E5BC4F]">
                {fallbackLetter}
              </span>
            )}
          </div>
          {rawSrc && (
            <p className="text-[11px] text-[#FFF3E6]/55 flex items-center gap-1">
              <Move className="w-3 h-3 text-[#D4A017]" /> Drag photo inside circle to reposition
            </p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => {
              setError('');
              cameraRef.current?.click();
            }}
            className="min-h-[44px] px-3 rounded-xl bg-[#0B6B3A]/35 border border-[#1FA34A]/45 text-xs font-medium text-white flex items-center justify-center gap-2 cursor-pointer"
          >
            <Camera className="w-4 h-4 text-[#D4A017]" /> Take Photo
          </button>
          <button
            type="button"
            onClick={() => {
              setError('');
              galleryRef.current?.click();
            }}
            className="min-h-[44px] px-3 rounded-xl border border-white/15 text-xs font-medium text-[#FFF3E6] hover:bg-white/5 flex items-center justify-center gap-2 cursor-pointer"
          >
            <ImagePlus className="w-4 h-4 text-[#E5BC4F]" /> Gallery
          </button>
          <input
            ref={cameraRef}
            type="file"
            accept="image/*"
            capture="user"
            onChange={(e) => handleFile(e, 'camera')}
            className="hidden"
          />
          <input
            ref={galleryRef}
            type="file"
            accept="image/*"
            onChange={(e) => handleFile(e, 'gallery')}
            className="hidden"
          />
        </div>

        {rawSrc && (
          <div className="space-y-3 p-3.5 rounded-xl bg-[#050505] border border-white/10">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-[#FFF3E6]/80 font-medium">Crop adjustments</span>
              <button
                type="button"
                onClick={() => {
                  setZoom(1);
                  setOffsetX(0);
                  setOffsetY(0);
                }}
                className="text-[11px] text-[#E5BC4F] flex items-center gap-1 cursor-pointer hover:underline"
              >
                <RotateCcw className="w-3 h-3" /> Reset
              </button>
            </div>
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

        {error && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200 leading-relaxed">
            {error}
          </div>
        )}
      </div>
    </ModalSheet>
  );
}
