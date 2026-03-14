'use client';

import { useMemo } from 'react';

interface AudioPreviewProps {
  file: File | null;
}

export default function AudioPreview({ file }: AudioPreviewProps) {
  const url = useMemo(() => {
    if (!file) return null;
    return URL.createObjectURL(file);
  }, [file]);

  if (!url) return null;

  return (
    <div className="bg-zinc-900 rounded-xl p-4">
      <audio src={url} controls className="w-full" />
    </div>
  );
}
