'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams } from 'next/navigation';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { LipSyncJob, JobStatus } from '@/types';
import StatusBadge from '@/components/StatusBadge';
import ProgressBar from '@/components/ProgressBar';
import Link from 'next/link';

export default function JobPage() {
  const params = useParams<{ id: string }>();
  const jobId = params.id;

  const [job, setJob] = useState<LipSyncJob | null>(null);
  const [loading, setLoading] = useState(true);

  // Poll Higgsfield status for active jobs
  const pollStatus = useCallback(async () => {
    if (!jobId) return;
    try {
      await fetch(`/api/jobs/${jobId}/status`, { method: 'POST' });
    } catch {
      // Polling errors are non-critical; Firestore listener will pick up changes
    }
  }, [jobId]);

  // Listen to Firestore for real-time updates
  useEffect(() => {
    if (!jobId) return;

    const unsubscribe = onSnapshot(doc(db, 'jobs', jobId), (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        setJob({
          ...data,
          createdAt: data.createdAt?.toDate() ?? new Date(),
          updatedAt: data.updatedAt?.toDate() ?? new Date(),
        } as LipSyncJob);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [jobId]);

  // Poll while job is active
  useEffect(() => {
    if (!job) return;
    if (job.status === 'completed' || job.status === 'failed') return;

    // Initial poll
    pollStatus();

    const interval = setInterval(pollStatus, 5000);
    return () => clearInterval(interval);
  }, [job?.status, pollStatus]);

  if (loading) {
    return (
      <main className="min-h-screen bg-zinc-950 text-white flex items-center justify-center">
        <div className="animate-pulse text-zinc-400">Carregando...</div>
      </main>
    );
  }

  if (!job) {
    return (
      <main className="min-h-screen bg-zinc-950 text-white flex items-center justify-center">
        <div className="text-center">
          <p className="text-zinc-400 mb-4">Job não encontrado</p>
          <Link href="/" className="text-blue-400 hover:underline">
            Voltar ao início
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-zinc-950 text-white">
      <div className="max-w-3xl mx-auto px-4 py-16">
        <Link
          href="/"
          className="text-zinc-500 hover:text-zinc-300 text-sm mb-8 inline-block"
        >
          &larr; Novo lip-sync
        </Link>

        <div className="flex items-center justify-between mb-8">
          <h1 className="text-2xl font-bold">Resultado</h1>
          <StatusBadge status={job.status} />
        </div>

        {/* Progress Bar */}
        <div className="mb-8">
          <ProgressBar status={job.status} />
        </div>

        {/* Result Video */}
        {job.status === 'completed' && job.resultVideoUrl && (
          <div className="space-y-4">
            <div className="rounded-xl overflow-hidden bg-black">
              <video
                src={job.resultVideoUrl}
                controls
                autoPlay
                className="w-full max-h-[480px] object-contain"
              />
            </div>
            <a
              href={job.resultVideoUrl}
              download
              target="_blank"
              rel="noopener noreferrer"
              className="block w-full text-center py-3 rounded-xl bg-green-600 hover:bg-green-500 font-semibold transition-colors"
            >
              Baixar Vídeo
            </a>
          </div>
        )}

        {/* Error State */}
        {job.status === 'failed' && (
          <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-6 text-center">
            <p className="text-red-400 mb-2">Erro ao processar o vídeo</p>
            {job.error && (
              <p className="text-red-300/60 text-sm">{job.error}</p>
            )}
            <Link
              href="/"
              className="inline-block mt-4 text-blue-400 hover:underline"
            >
              Tentar novamente
            </Link>
          </div>
        )}

        {/* Processing state info */}
        {(job.status === 'queued' || job.status === 'processing') && (
          <div className="bg-zinc-900 rounded-xl p-6 text-center">
            <div className="animate-spin w-8 h-8 border-2 border-zinc-700 border-t-blue-500 rounded-full mx-auto mb-4" />
            <p className="text-zinc-300">
              {job.status === 'queued'
                ? 'Seu vídeo está na fila de processamento...'
                : 'A IA está sincronizando os lábios com o áudio...'}
            </p>
            <p className="text-zinc-500 text-sm mt-2">
              Isso pode levar alguns minutos. Você pode fechar esta página e voltar depois.
            </p>
          </div>
        )}

        {/* Job Info */}
        <div className="mt-8 bg-zinc-900/50 rounded-xl p-4 text-sm text-zinc-500 space-y-1">
          <p>ID: {job.id}</p>
          <p>Vídeo: {job.videoName}</p>
          <p>Áudio: {job.audioName}</p>
          <p>Criado: {job.createdAt.toLocaleString('pt-BR')}</p>
        </div>
      </div>
    </main>
  );
}
