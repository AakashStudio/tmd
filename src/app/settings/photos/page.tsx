"use client";

import React, { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { useProfile } from "@/hooks/useProfile";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import {
  ArrowLeft,
  Trash2,
  Star,
  Plus,
  AlertCircle,
  Image as ImageIcon,
  Camera,
  Sparkles,
  Loader2,
} from "lucide-react";

export default function PhotosManagerPage() {
  const router = useRouter();
  const { profile, addPhoto, deletePhoto, reorderPhotos, isLoading } = useProfile();

  const [photoUrlInput, setPhotoUrlInput] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const photos = profile?.photos || [];

  const handleTriggerUpload = () => {
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
      fileInputRef.current.click();
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (photos.length >= 6) {
      setError("Maximum limit reached: You can upload a maximum of 6 photos.");
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      setError("Photo size must be less than 15MB");
      return;
    }

    try {
      setIsUploading(true);
      setError(null);

      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to upload image");
      }

      await addPhoto(data.url);
    } catch (err: any) {
      setError(err.message || "Failed to upload photo");
    } finally {
      setIsUploading(false);
    }
  };

  const handleAddPhoto = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!photoUrlInput.trim()) return;
    if (photos.length >= 6) {
      setError("Maximum 6 photos allowed.");
      return;
    }
    try {
      setIsUploading(true);
      setError(null);
      await addPhoto(photoUrlInput.trim());
      setPhotoUrlInput("");
    } catch (err: any) {
      setError(err.message || "Failed to add photo");
    } finally {
      setIsUploading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (photos.length <= 1) {
      setError("You must have at least 1 profile photo.");
      return;
    }
    try {
      setError(null);
      await deletePhoto(id);
    } catch (err: any) {
      setError(err.message || "Failed to delete photo");
    }
  };

  const handleSetPrimary = async (photoId: string) => {
    try {
      setError(null);
      const reorderedIds = [
        photoId,
        ...photos.filter((p) => p.id !== photoId).map((p) => p.id),
      ];
      await reorderPhotos(reorderedIds, photoId);
    } catch (err: any) {
      setError(err.message || "Failed to set primary photo");
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#121110] flex items-center justify-center text-[#F5F4F2]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 rounded-full border-2 border-[#FFC629] border-t-transparent animate-spin" />
          <p className="text-xs text-[#A8A39B] font-medium">Loading photo manager...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#121110] flex flex-col items-center justify-start py-4 sm:py-8 px-3 sm:px-4 w-full box-border overflow-x-hidden">
      <div className="w-full max-w-md bg-[#191816] text-[#F5F4F2] rounded-2xl border border-[#2e2c28] shadow-xl p-5 sm:p-6 pb-24 relative box-border overflow-hidden">
        {/* Top Bar */}
        <div className="flex items-center justify-between pb-4 mb-5 border-b border-[#2e2c28]">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => router.back()}
              className="w-9 h-9 rounded-lg bg-[#22201d] border border-[#35322d] hover:border-[#FFC629]/50 flex items-center justify-center text-[#FFC629] transition active:scale-95 shadow-sm"
            >
              <ArrowLeft className="w-4 h-4 text-[#FFC629]" />
            </button>
            <div>
              <h1 className="text-base font-bold text-[#F5F4F2] tracking-tight flex items-center gap-2">
                <span>Manage Photos</span>
                <Camera className="w-3.5 h-3.5 text-[#FFC629]" />
              </h1>
              <p className="text-[11px] text-[#A8A39B]">
                {photos.length} of 6 slots used (first photo is primary)
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-md bg-amber-500/10 border border-amber-500/25 text-[#FFC629] text-[10px] font-bold uppercase tracking-wider">
            {photos.length}/6 Photos
          </span>
        </div>

        {error && (
          <div className="mb-5 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300 font-medium flex items-center gap-2.5 animate-in fade-in">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        {/* Photos Grid */}
        <div className="grid grid-cols-2 gap-3 mb-6">
          {photos.map((photo, index) => (
            <div
              key={photo.id}
              className="relative aspect-[3/4] rounded-xl overflow-hidden border border-[#35322d] bg-[#22201d] group shadow-sm"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photo.url}
                alt={`Photo ${index + 1}`}
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.currentTarget.src =
                    "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=500";
                }}
              />

              {/* Primary Badge */}
              {photo.isPrimary && (
                <div className="absolute top-2.5 left-2.5 z-10">
                  <span className="px-2.5 py-1 rounded-md bg-[#FFC629] text-[#121110] text-[10px] font-bold shadow-sm flex items-center gap-1">
                    ★ Primary
                  </span>
                </div>
              )}

              {/* Bottom Actions Overlay */}
              <div className="absolute bottom-0 left-0 right-0 p-2.5 bg-gradient-to-t from-black/90 via-black/60 to-transparent flex items-center justify-between z-10">
                {!photo.isPrimary ? (
                  <button
                    type="button"
                    onClick={() => handleSetPrimary(photo.id)}
                    className="text-[10px] font-semibold text-white bg-black/70 backdrop-blur-md border border-amber-400/40 hover:bg-[#FFC629] hover:text-[#121110] px-2.5 py-1 rounded-md transition active:scale-95 flex items-center gap-1 shadow-sm"
                  >
                    <Star className="w-3 h-3 text-[#FFC629] fill-[#FFC629]" />
                    <span>Make Primary</span>
                  </button>
                ) : (
                  <span className="text-[10px] text-[#C9C6C1] font-semibold pl-1">
                    Card Cover
                  </span>
                )}

                {photos.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleDelete(photo.id)}
                    className="w-7 h-7 rounded-md bg-black/70 backdrop-blur-md border border-rose-500/30 text-rose-400 hover:bg-rose-500 hover:text-white flex items-center justify-center transition active:scale-95 ml-auto shadow-sm"
                    title="Delete Photo"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}

          {/* Hidden File Input for Device Gallery / Camera */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleFileSelect}
          />

          {/* Empty Placeholder Slots (Clickable to Upload) */}
          {Array.from({ length: Math.max(0, 6 - photos.length) }).map((_, i) => (
            <button
              key={`empty_${i}`}
              type="button"
              onClick={handleTriggerUpload}
              disabled={isUploading}
              className="aspect-[3/4] rounded-xl border-2 border-dashed border-[#35322d] hover:border-[#FFC629] bg-[#22201d] hover:bg-amber-400/5 flex flex-col items-center justify-center text-[#959088] group cursor-pointer transition-all active:scale-95 shadow-sm"
            >
              <div className="w-9 h-9 rounded-lg bg-[#191816] border border-[#35322d] group-hover:bg-[#FFC629] text-[#FFC629] group-hover:text-[#121110] flex items-center justify-center mb-1.5 transition-all shadow-sm font-bold">
                <Plus className="w-4 h-4 group-hover:scale-110 transition-transform" />
              </div>
              <span className="text-[11px] font-semibold group-hover:text-[#F5F4F2] transition">
                Slot {photos.length + i + 1}
              </span>
            </button>
          ))}
        </div>

        {/* Upload Actions */}
        {photos.length < 6 && (
          <div className="space-y-3 pt-1">
            <button
              type="button"
              onClick={handleTriggerUpload}
              disabled={isUploading}
              className="w-full py-3.5 rounded-lg bg-[#FFC629] hover:bg-[#ffcf47] text-[#121110] font-bold text-sm tracking-wide shadow-sm transition active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {isUploading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-[#121110]" />
                  <span>Uploading photo...</span>
                </>
              ) : (
                <>
                  <ImageIcon className="w-4 h-4 text-[#121110]" />
                  <span>Upload from Phone Gallery / Camera</span>
                </>
              )}
            </button>

            {/* Fallback URL Input */}
            <form
              onSubmit={handleAddPhoto}
              className="p-4 rounded-xl bg-[#22201d] border border-[#35322d] space-y-2"
            >
              <span className="text-[11px] font-bold text-[#A8A39B] uppercase tracking-wider block">
                Or paste photo direct link
              </span>
              <div className="flex gap-2">
                <input
                  placeholder="Paste direct image URL (https://...)"
                  value={photoUrlInput}
                  onChange={(e) => setPhotoUrlInput(e.target.value)}
                  disabled={isUploading}
                  className="flex-1 px-3.5 py-2.5 rounded-lg bg-[#141311] border border-[#35322d] text-[#F5F4F2] text-xs font-medium focus:outline-none focus:border-[#FFC629]"
                />
                <button
                  type="submit"
                  disabled={isUploading || !photoUrlInput.trim()}
                  className="px-4 py-2.5 rounded-lg bg-[#2a2723] hover:bg-[#35322d] border border-[#3a3630] text-[#F5F4F2] font-semibold text-xs transition disabled:opacity-40"
                >
                  Add
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
