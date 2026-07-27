"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface UploadedFile {
  storedObjectId?: string;
  fileUrl: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
}

interface UploadResponse {
  success?: boolean;
  demo?: boolean;
  data?: UploadedFile;
  error?: string;
}

export function useResourceUpload() {
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  // The progress bar resets on a short delay after the request settles; clear it
  // on unmount so navigating away mid-upload cannot set state on a dead component.
  const resetTimerRef = useRef<number | undefined>(undefined);

  useEffect(() => () => {
    if (resetTimerRef.current) window.clearTimeout(resetTimerRef.current);
  }, []);

  const upload = useCallback(async (
    file: File,
    purpose: "POST_IMAGE" | "RESOURCE" = "RESOURCE",
  ): Promise<UploadedFile> => {
    setIsUploading(true);
    setProgress(20);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("purpose", purpose);
      setProgress(45);

      const response = await fetch("/api/uploads", {
        method: "POST",
        body: formData,
      });
      setProgress(85);

      const payload = (await response.json()) as UploadResponse;
      if (!response.ok || !payload.data) {
        throw new Error(payload.error || "Dosya yüklenemedi.");
      }

      setProgress(100);
      return payload.data;
    } finally {
      setIsUploading(false);
      if (resetTimerRef.current) window.clearTimeout(resetTimerRef.current);
      resetTimerRef.current = window.setTimeout(() => setProgress(0), 500);
    }
  }, []);

  return { upload, isUploading, progress };
}
