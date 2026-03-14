import type { JobStatus } from '@/types';

const statusConfig: Record<JobStatus, { label: string; color: string }> = {
  uploading: { label: 'Enviando...', color: 'bg-yellow-500/20 text-yellow-400' },
  queued: { label: 'Na fila', color: 'bg-blue-500/20 text-blue-400' },
  processing: { label: 'Processando', color: 'bg-purple-500/20 text-purple-400' },
  completed: { label: 'Concluído', color: 'bg-green-500/20 text-green-400' },
  failed: { label: 'Falhou', color: 'bg-red-500/20 text-red-400' },
};

export default function StatusBadge({ status }: { status: JobStatus }) {
  const config = statusConfig[status];
  return (
    <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${config.color}`}>
      {(status === 'uploading' || status === 'processing') && (
        <span className="w-2 h-2 rounded-full bg-current mr-2 animate-pulse" />
      )}
      {config.label}
    </span>
  );
}
