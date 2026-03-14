'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import FileDropzone from '@/components/FileDropzone';
import VideoPreview from '@/components/VideoPreview';
import AudioPreview from '@/components/AudioPreview';
import { uploadAndCreateJob, type UploadProgress } from '@/lib/uploadFiles';
import {
  ACCEPTED_VIDEO_TYPES,
  ACCEPTED_AUDIO_TYPES,
  MAX_VIDEO_SIZE,
  MAX_AUDIO_SIZE,
} from '@/types';

export default function HomePage() {
  const router = useRouter();
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<UploadProgress | null>(null);
  const [error, setError] = useState<string | null>(null);

  const canSubmit = videoFile && audioFile && !isUploading;

  async function handleSubmit() {
    if (!videoFile || !audioFile) return;

    setIsUploading(true);
    setError(null);

    try {
      const jobId = await uploadAndCreateJob(videoFile, audioFile, setUploadProgress);

      // Trigger processing via API
      const response = await fetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobId }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to start processing');
      }

      router.push(`/jobs/${jobId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao processar. Tente novamente.');
      setIsUploading(false);
      setUploadProgress(null);
    }
  }

  return (
    <main className="min-h-screen bg-zinc-950 text-white">
      <div className="max-w-3xl mx-auto px-4 py-16">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold mb-3">LypSync</h1>
          <p className="text-zinc-400 text-lg">
            Sincronize os lábios de qualquer vídeo com um novo áudio usando IA
          </p>
        </div>

        <div className="space-y-6">
          {/* Video Upload */}
          <div>
            <label className="block text-sm font-medium text-zinc-300 mb-2">
              Vídeo
            </label>
            <FileDropzone
              label="Selecione um vídeo (MP4, MOV, WebM)"
              accept={ACCEPTED_VIDEO_TYPES}
              maxSize={MAX_VIDEO_SIZE}
              file={videoFile}
              onFileSelected={setVideoFile}
              icon={<span>🎬</span>}
            />
            <VideoPreview file={videoFile} />
          </div>

          {/* Audio Upload */}
          <div>
            <label className="block text-sm font-medium text-zinc-300 mb-2">
              Áudio
            </label>
            <FileDropzone
              label="Selecione um áudio (MP3, WAV, M4A)"
              accept={ACCEPTED_AUDIO_TYPES}
              maxSize={MAX_AUDIO_SIZE}
              file={audioFile}
              onFileSelected={setAudioFile}
              icon={<span>🎵</span>}
            />
            <AudioPreview file={audioFile} />
          </div>

          {/* Upload Progress */}
          {isUploading && uploadProgress && (
            <div className="bg-zinc-900 rounded-xl p-4 space-y-3">
              <p className="text-sm text-zinc-300">Enviando arquivos...</p>
              <div>
                <div className="flex justify-between text-xs text-zinc-500 mb-1">
                  <span>Vídeo</span>
                  <span>{Math.round(uploadProgress.videoProgress)}%</span>
                </div>
                <div className="h-2 bg-zinc-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-500 rounded-full transition-all duration-300"
                    style={{ width: `${uploadProgress.videoProgress}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-xs text-zinc-500 mb-1">
                  <span>Áudio</span>
                  <span>{Math.round(uploadProgress.audioProgress)}%</span>
                </div>
                <div className="h-2 bg-zinc-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-500 rounded-full transition-all duration-300"
                    style={{ width: `${uploadProgress.audioProgress}%` }}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4">
              <p className="text-red-400 text-sm">{error}</p>
            </div>
          )}

          {/* Submit Button */}
          <button
            onClick={handleSubmit}
            disabled={!canSubmit}
            className={`
              w-full py-4 rounded-xl font-semibold text-lg transition-all duration-200
              ${canSubmit
                ? 'bg-blue-600 hover:bg-blue-500 cursor-pointer'
                : 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
              }
            `}
          >
            {isUploading ? 'Enviando...' : 'Gerar Lip-Sync'}
          </button>
        </div>
      </div>
    </main>
  );
}
