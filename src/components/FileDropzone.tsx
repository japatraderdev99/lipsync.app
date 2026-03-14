'use client';

import { useCallback } from 'react';
import { useDropzone, type Accept } from 'react-dropzone';

interface FileDropzoneProps {
  label: string;
  accept: Accept;
  maxSize: number;
  file: File | null;
  onFileSelected: (file: File) => void;
  icon: React.ReactNode;
}

export default function FileDropzone({
  label,
  accept,
  maxSize,
  file,
  onFileSelected,
  icon,
}: FileDropzoneProps) {
  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      if (acceptedFiles.length > 0) {
        onFileSelected(acceptedFiles[0]);
      }
    },
    [onFileSelected]
  );

  const { getRootProps, getInputProps, isDragActive, fileRejections } =
    useDropzone({
      onDrop,
      accept,
      maxSize,
      multiple: false,
    });

  const maxSizeMB = Math.round(maxSize / (1024 * 1024));

  return (
    <div
      {...getRootProps()}
      className={`
        border-2 border-dashed rounded-xl p-8 text-center cursor-pointer
        transition-all duration-200
        ${isDragActive
          ? 'border-blue-500 bg-blue-500/10'
          : file
            ? 'border-green-500 bg-green-500/5'
            : 'border-zinc-700 hover:border-zinc-500 bg-zinc-900/50'
        }
      `}
    >
      <input {...getInputProps()} />
      <div className="flex flex-col items-center gap-3">
        <div className="text-4xl">{icon}</div>
        {file ? (
          <>
            <p className="text-green-400 font-medium">{file.name}</p>
            <p className="text-sm text-zinc-500">
              {(file.size / (1024 * 1024)).toFixed(1)} MB — Clique para trocar
            </p>
          </>
        ) : (
          <>
            <p className="text-zinc-300 font-medium">{label}</p>
            <p className="text-sm text-zinc-500">
              Arraste ou clique para selecionar (máx {maxSizeMB}MB)
            </p>
          </>
        )}
        {fileRejections.length > 0 && (
          <p className="text-red-400 text-sm mt-1">
            {fileRejections[0].errors[0].message}
          </p>
        )}
      </div>
    </div>
  );
}
