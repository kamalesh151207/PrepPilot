"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, Loader2, RotateCcw, Trash2, X, ZoomIn } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ProfileAvatar } from "@/components/ui/ProfileAvatar";
import { Button } from "@/components/ui/Button";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import type { UserProfile } from "@/types";

const ACCEPTED_TYPES = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp"]);

export function ProfilePhotoUploader({
  compact = false,
}: {
  compact?: boolean;
}) {
  const reduced = useReducedMotion();
  const { profile, firebaseUser, refreshProfile } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [previewSrc, setPreviewSrc] = useState<string | null>(null);
  const [cropOpen, setCropOpen] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0 });
  const imgRef = useRef<HTMLImageElement | null>(null);

  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const currentPhoto = profile?.photo_url || firebaseUser?.photoURL || null;

  useEffect(() => {
    return () => {
      if (previewSrc) URL.revokeObjectURL(previewSrc);
    };
  }, [previewSrc]);

  function handleSelectFile(e: React.ChangeEvent<HTMLInputElement>) {
    setError(null);
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!ACCEPTED_TYPES.has(file.type)) {
      setError("Please select a JPG, JPEG, PNG, or WebP image.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Image must be 5 MB or smaller.");
      return;
    }

    const url = URL.createObjectURL(file);
    setPreviewSrc(url);
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    setCropOpen(true);
  }

  async function handleConfirmCropUpload() {
    if (!imgRef.current) return;
    setError(null);
    setUploading(true);

    try {
      const img = imgRef.current;
      const canvas = document.createElement("canvas");
      const outSize = 400;
      canvas.width = outSize;
      canvas.height = outSize;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas unavailable.");

      const viewportSize = 240;
      const baseScale = Math.max(
        viewportSize / img.naturalWidth,
        viewportSize / img.naturalHeight
      );
      const totalScale = baseScale * zoom * (outSize / viewportSize);
      const drawW = img.naturalWidth * totalScale;
      const drawH = img.naturalHeight * totalScale;
      const drawX = (outSize - drawW) / 2 + offset.x * (outSize / viewportSize);
      const drawY = (outSize - drawH) / 2 + offset.y * (outSize / viewportSize);

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, outSize, outSize);
      ctx.drawImage(img, drawX, drawY, drawW, drawH);

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/webp", 0.88)
      );
      if (!blob) throw new Error("Failed to process cropped image.");

      const form = new FormData();
      form.append("file", blob, "avatar.webp");
      await apiFetch<UserProfile>("/settings/profile-photo", {
        method: "POST",
        body: form,
      });
      await refreshProfile();
      setCropOpen(false);
    } catch (err) {
      setError((err as Error).message || "Could not upload profile photo.");
    } finally {
      setUploading(false);
    }
  }

  async function handleRemovePhoto() {
    setError(null);
    setUploading(true);
    try {
      await apiFetch<UserProfile>("/settings/profile-photo", {
        method: "DELETE",
      });
      await refreshProfile();
    } catch (err) {
      setError((err as Error).message || "Could not remove profile photo.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center gap-4">
        <ProfileAvatar
          name={profile?.name || firebaseUser?.displayName}
          email={firebaseUser?.email || profile?.email}
          photoUrl={currentPhoto}
          size={compact ? "md" : "lg"}
        />

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={handleSelectFile}
          />
          <Button
            type="button"
            size="sm"
            variant="secondary"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
          >
            {uploading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Camera className="h-3.5 w-3.5" />
            )}
            {currentPhoto ? "Change Photo" : "Upload Photo"}
          </Button>

          {currentPhoto && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={uploading}
              onClick={handleRemovePhoto}
              className="text-error hover:bg-error/10 hover:text-error"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Remove
            </Button>
          )}
        </div>
      </div>

      {!compact && (
        <p className="text-xs text-muted">
          Supports JPG, PNG, and WebP up to 5 MB. Cropped and optimized automatically.
        </p>
      )}

      {error && (
        <p role="alert" className="text-xs text-error">
          {error}
        </p>
      )}

      {/* Interactive Crop & Reposition Modal */}
      <AnimatePresence>
        {cropOpen && previewSrc && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0.08 : 0.15 }}
            role="dialog"
            aria-modal="true"
            aria-label="Crop and reposition profile photo"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
          >
            <motion.div
              initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 8 }}
              className="w-full max-w-sm rounded-2xl border border-border bg-surface p-6 shadow-xl"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-heading text-base font-bold">
                  Crop &amp; Reposition Photo
                </h3>
                <button
                  type="button"
                  aria-label="Close cropper"
                  disabled={uploading}
                  onClick={() => setCropOpen(false)}
                  className="rounded-lg p-1 text-muted hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <p className="mt-1 text-xs text-muted">
                Drag the image to center it, and use the slider to zoom.
              </p>

              {/* Circular Viewport */}
              <div
                onPointerDown={(e) => {
                  setDragging(true);
                  dragStartRef.current = {
                    x: e.clientX - offset.x,
                    y: e.clientY - offset.y,
                  };
                }}
                onPointerMove={(e) => {
                  if (!dragging) return;
                  setOffset({
                    x: e.clientX - dragStartRef.current.x,
                    y: e.clientY - dragStartRef.current.y,
                  });
                }}
                onPointerUp={() => setDragging(false)}
                onPointerLeave={() => setDragging(false)}
                className="relative mx-auto mt-5 h-60 w-60 cursor-grab select-none overflow-hidden rounded-full border-2 border-primary/60 bg-background active:cursor-grabbing"
              >
                <img
                  ref={imgRef}
                  src={previewSrc}
                  alt="Crop preview"
                  draggable={false}
                  style={{
                    transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom})`,
                  }}
                  className="h-full w-full object-cover transition-transform duration-75"
                />
              </div>

              <div className="mt-5 flex items-center gap-3">
                <ZoomIn className="h-4 w-4 shrink-0 text-muted" />
                <input
                  type="range"
                  aria-label="Zoom"
                  min={1}
                  max={3}
                  step={0.05}
                  value={zoom}
                  onChange={(e) => setZoom(Number(e.target.value))}
                  className="w-full accent-primary"
                />
                <button
                  type="button"
                  title="Reset position"
                  onClick={() => {
                    setZoom(1);
                    setOffset({ x: 0, y: 0 });
                  }}
                  className="rounded-lg border border-border p-1.5 text-muted hover:text-foreground"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="mt-6 flex justify-end gap-2.5">
                <Button
                  type="button"
                  variant="secondary"
                  disabled={uploading}
                  onClick={() => setCropOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  disabled={uploading}
                  onClick={handleConfirmCropUpload}
                >
                  {uploading && <Loader2 className="h-4 w-4 animate-spin" />}
                  {uploading ? "Uploading..." : "Save Photo"}
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
