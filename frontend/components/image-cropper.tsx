"use client";

import React, { useState, useRef, useCallback, useEffect } from "react";
import { X, Check, ZoomIn, ZoomOut } from "lucide-react";
import AvatarEditor from "react-avatar-editor";

const CROP_SIZE = 280;
const IMAGE_FORMAT = "image/webp";

interface ImageCropperProps {
  src: string;
  onCropComplete: (croppedImageBase64: string) => void;
  onCancel: () => void;
}

export function ImageCropper({ src, onCropComplete, onCancel }: ImageCropperProps) {
  const editorRef = useRef<any>(null);
  
  const [scale, setScale] = useState<number>(1);
  const [rotate] = useState<number>(0);
  const [position, setPosition] = useState<{ x: number; y: number }>({ x: 0.5, y: 0.5 });

  const handleConfirm = useCallback(async () => {
    if (!editorRef.current) return;
    try {
      const canvas = editorRef.current.getImageScaledToCanvas();
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
      }
      const dataUrl = canvas.toDataURL(IMAGE_FORMAT, 0.95);
      onCropComplete(dataUrl);
    } catch (error) {
      console.error("Error processing image:", error);
    }
  }, [onCropComplete]);

  // Scroll wheel zoom on the editor area
  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.1 : 0.1;
    setScale(prev => Math.min(Math.max(prev + delta, 0.5), 3));
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 sm:items-center" role="dialog" aria-modal="true" aria-label="Crop your photo">
      <div className="flex w-full max-w-md flex-col items-center rounded-t-[28px] border-t border-line bg-surface px-5 pb-[calc(20px+env(safe-area-inset-bottom))] pt-3 text-ink sm:rounded-[28px] sm:border">
        <div className="mx-auto h-1 w-10 rounded-full bg-white/15" />
        <div className="flex w-full items-center justify-between pb-4 pt-3">
          <h2 className="text-[20px] font-semibold">Crop your photo</h2>
          <button onClick={onCancel} type="button" aria-label="Cancel" className="s-press grid size-10 place-items-center rounded-full bg-white/[0.06] text-ink-2">
            <X size={18} />
          </button>
        </div>

        <div
          className="relative cursor-grab select-none overflow-hidden rounded-full bg-ground ring-2 ring-volt/60 active:cursor-grabbing"
          style={{ width: `${CROP_SIZE}px`, height: `${CROP_SIZE}px`, touchAction: "none" }}
          onWheel={handleWheel}
        >
          <AvatarEditor
            ref={editorRef}
            image={src}
            width={CROP_SIZE * 3}
            height={CROP_SIZE * 3}
            border={0}
            borderRadius={0}
            color={[0, 0, 0, 0.8]}
            scale={scale}
            rotate={rotate}
            position={position}
            onPositionChange={setPosition}
            style={{ width: `${CROP_SIZE}px`, height: `${CROP_SIZE}px` }}
          />
        </div>

        <div className="mt-6 flex w-full items-center gap-3">
          <ZoomOut size={20} className="shrink-0 text-ink-3" aria-hidden="true" />
          <input
            type="range"
            min="0.5"
            max="3"
            step="0.01"
            value={scale}
            aria-label="Zoom"
            onChange={(e) => setScale(parseFloat(e.target.value))}
            className="h-11 flex-1 cursor-pointer accent-[#D4F829]"
          />
          <ZoomIn size={20} className="shrink-0 text-ink-3" aria-hidden="true" />
        </div>
        <p className="mt-1 text-[13px] text-ink-3">Drag to move, slide to zoom</p>

        <div className="mt-5 grid w-full grid-cols-2 gap-2">
          <button onClick={onCancel} type="button" className="s-press h-12 rounded-full border border-line-strong text-[15px] font-semibold hover:bg-white/[0.06]">
            Cancel
          </button>
          <button onClick={handleConfirm} type="button" className="s-press flex h-12 items-center justify-center gap-2 rounded-full bg-volt text-[15px] font-semibold text-volt-ink">
            <Check size={18} strokeWidth={2.5} /> Use photo
          </button>
        </div>
      </div>
    </div>
  );
}
