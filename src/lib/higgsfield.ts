const HIGGSFIELD_BASE_URL = 'https://api.higgsfield.ai/v1';

function getAuthHeader(): string {
  const keyId = process.env.HIGGSFIELD_KEY_ID;
  const keySecret = process.env.HIGGSFIELD_KEY_SECRET;
  if (!keyId || !keySecret) {
    throw new Error('Higgsfield API credentials not configured');
  }
  return `Key ${keyId}:${keySecret}`;
}

export interface HiggsfieldGenerationRequest {
  video_url: string;
  audio_url: string;
}

export interface HiggsfieldGenerationResponse {
  request_id: string;
}

export interface HiggsfieldStatusResponse {
  status: 'queued' | 'processing' | 'completed' | 'failed';
  video?: { url: string }[];
  error?: string;
}

export async function createLipSyncGeneration(
  videoUrl: string,
  audioUrl: string
): Promise<HiggsfieldGenerationResponse> {
  const response = await fetch(`${HIGGSFIELD_BASE_URL}/generations`, {
    method: 'POST',
    headers: {
      'Authorization': getAuthHeader(),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      type: 'lipsync-2',
      video_url: videoUrl,
      audio_url: audioUrl,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Higgsfield API error: ${response.status} - ${error}`);
  }

  return response.json();
}

export async function getLipSyncStatus(
  requestId: string
): Promise<HiggsfieldStatusResponse> {
  const response = await fetch(`${HIGGSFIELD_BASE_URL}/generations/${requestId}`, {
    method: 'GET',
    headers: {
      'Authorization': getAuthHeader(),
    },
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Higgsfield API error: ${response.status} - ${error}`);
  }

  return response.json();
}
