import type { JobStatus } from '@/types';

const steps: { key: JobStatus; label: string }[] = [
  { key: 'uploading', label: 'Upload' },
  { key: 'queued', label: 'Na fila' },
  { key: 'processing', label: 'Processando' },
  { key: 'completed', label: 'Concluído' },
];

const stepOrder: JobStatus[] = ['uploading', 'queued', 'processing', 'completed'];

export default function ProgressBar({ status }: { status: JobStatus }) {
  const currentIndex = status === 'failed' ? -1 : stepOrder.indexOf(status);

  return (
    <div className="flex items-center gap-2 w-full">
      {steps.map((step, i) => {
        const isActive = i === currentIndex;
        const isCompleted = i < currentIndex;
        const isFailed = status === 'failed';

        return (
          <div key={step.key} className="flex-1">
            <div
              className={`h-2 rounded-full transition-all duration-500 ${
                isFailed
                  ? 'bg-red-500/30'
                  : isCompleted
                    ? 'bg-green-500'
                    : isActive
                      ? 'bg-blue-500 animate-pulse'
                      : 'bg-zinc-700'
              }`}
            />
            <p
              className={`text-xs mt-1 text-center ${
                isActive ? 'text-white font-medium' : 'text-zinc-500'
              }`}
            >
              {step.label}
            </p>
          </div>
        );
      })}
    </div>
  );
}
