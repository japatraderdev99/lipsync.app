import * as admin from 'firebase-admin';
import { onDocumentCreated } from 'firebase-functions/v2/firestore';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { defineSecret } from 'firebase-functions/params';

admin.initializeApp();

const db = admin.firestore();
const storage = admin.storage();

const higgsfieldKeyId = defineSecret('HIGGSFIELD_KEY_ID');
const higgsfieldKeySecret = defineSecret('HIGGSFIELD_KEY_SECRET');

const HIGGSFIELD_BASE_URL = 'https://api.higgsfield.ai/v1';

function getAuthHeader(keyId: string, keySecret: string): string {
  return `Key ${keyId}:${keySecret}`;
}

async function getSignedUrl(filePath: string): Promise<string> {
  const bucket = storage.bucket();
  const file = bucket.file(filePath);
  const [url] = await file.getSignedUrl({
    action: 'read',
    expires: Date.now() + 60 * 60 * 1000,
  });
  return url;
}

/**
 * Triggered when a new job document is created in Firestore.
 * Sends the video and audio to Higgsfield for lip-sync processing.
 */
export const processLipSync = onDocumentCreated(
  {
    document: 'jobs/{jobId}',
    secrets: [higgsfieldKeyId, higgsfieldKeySecret],
  },
  async (event) => {
    const snapshot = event.data;
    if (!snapshot) return;

    const jobId = event.params.jobId;
    const data = snapshot.data();

    // Only process jobs that are in 'queued' status
    // (The API route sets it to 'queued' after upload)
    if (data.status !== 'queued') return;

    try {
      const videoUrl = await getSignedUrl(data.videoPath);
      const audioUrl = await getSignedUrl(data.audioPath);

      const response = await fetch(`${HIGGSFIELD_BASE_URL}/generations`, {
        method: 'POST',
        headers: {
          'Authorization': getAuthHeader(
            higgsfieldKeyId.value(),
            higgsfieldKeySecret.value()
          ),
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

      const result = await response.json();

      await db.collection('jobs').doc(jobId).update({
        higgsfieldRequestId: result.request_id,
        status: 'processing',
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    } catch (error) {
      console.error(`Error processing job ${jobId}:`, error);
      await db.collection('jobs').doc(jobId).update({
        status: 'failed',
        error: error instanceof Error ? error.message : 'Unknown error',
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    }
  }
);

/**
 * Runs every minute to poll Higgsfield API for active jobs.
 */
export const pollLipSyncStatus = onSchedule(
  {
    schedule: 'every 1 minutes',
    secrets: [higgsfieldKeyId, higgsfieldKeySecret],
  },
  async () => {
    const activeJobs = await db
      .collection('jobs')
      .where('status', 'in', ['queued', 'processing'])
      .get();

    if (activeJobs.empty) return;

    const promises = activeJobs.docs.map(async (jobDoc) => {
      const data = jobDoc.data();
      if (!data.higgsfieldRequestId) return;

      try {
        const response = await fetch(
          `${HIGGSFIELD_BASE_URL}/generations/${data.higgsfieldRequestId}`,
          {
            headers: {
              'Authorization': getAuthHeader(
                higgsfieldKeyId.value(),
                higgsfieldKeySecret.value()
              ),
            },
          }
        );

        if (!response.ok) return;

        const result = await response.json();
        const updateData: Record<string, unknown> = {
          status: result.status,
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        };

        if (result.status === 'completed' && result.video?.[0]?.url) {
          updateData.resultVideoUrl = result.video[0].url;
        }

        if (result.status === 'failed' && result.error) {
          updateData.error = result.error;
        }

        await jobDoc.ref.update(updateData);
      } catch (error) {
        console.error(`Error polling job ${jobDoc.id}:`, error);
      }
    });

    await Promise.all(promises);
  }
);
