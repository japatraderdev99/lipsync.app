export interface LipSyncJob {
  id: string;
  userId?: string;
  videoPath: string;
  audioPath: string;
  videoName: string;
  audioName: string;
  status: 'uploading' | 'queued' | 'processing' | 'completed' | 'failed';
  higgsfieldRequestId?: string;
  resultVideoUrl?: string;
  error?: string;
  createdAt: Date;
  updatedAt: Date;
}

export type JobStatus = LipSyncJob['status'];

export const ACCEPTED_VIDEO_TYPES: Record<string, string[]> = {
  'video/mp4': ['.mp4'],
  'video/quicktime': ['.mov'],
  'video/webm': ['.webm'],
};

export const ACCEPTED_AUDIO_TYPES: Record<string, string[]> = {
  'audio/mpeg': ['.mp3'],
  'audio/wav': ['.wav'],
  'audio/x-m4a': ['.m4a'],
  'audio/mp4': ['.m4a'],
};

export const MAX_VIDEO_SIZE = 100 * 1024 * 1024; // 100MB
export const MAX_AUDIO_SIZE = 20 * 1024 * 1024;  // 20MB
