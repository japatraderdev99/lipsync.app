'use client';

import { useMemo } from 'react';

interface VideoPreviewProps {
  file: File | null;
}

export default function VideoPreview({ file }: VideoPreviewProps) {
  const url = useMemo(() => {
    if (!file) return null;
    return URL.createObjectURL(file);
  }, [file]);

  if (!url) return null;

  return (
    <div className="rounded-xl overflow-hidden bg-black">
      <video
        src={url}
        controls
        className="w-full max-h-[360px] object-contain"
      />
    </div>
  );
}
