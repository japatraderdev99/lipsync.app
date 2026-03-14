import { NextRequest, NextResponse } from 'next/server';
import { createLipSyncGeneration } from '@/lib/higgsfield';
import { initializeApp, getApps, cert } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';

// Initialize Firebase Admin
if (getApps().length === 0) {
  initializeApp({
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  });
}

const adminDb = getFirestore();
const adminStorage = getStorage();

async function getSignedUrl(filePath: string): Promise<string> {
  const bucket = adminStorage.bucket();
  const file = bucket.file(filePath);
  const [url] = await file.getSignedUrl({
    action: 'read',
    expires: Date.now() + 60 * 60 * 1000, // 1 hour
  });
  return url;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { jobId } = body;

    if (!jobId) {
      return NextResponse.json({ error: 'jobId is required' }, { status: 400 });
    }

    // Get job from Firestore
    const jobDoc = await adminDb.collection('jobs').doc(jobId).get();
    if (!jobDoc.exists) {
      return NextResponse.json({ error: 'Job not found' }, { status: 404 });
    }

    const job = jobDoc.data()!;

    // Generate signed URLs for the uploaded files
    const videoUrl = await getSignedUrl(job.videoPath);
    const audioUrl = await getSignedUrl(job.audioPath);

    // Send to Higgsfield API
    const result = await createLipSyncGeneration(videoUrl, audioUrl);

    // Update job with Higgsfield request ID
    await adminDb.collection('jobs').doc(jobId).update({
      higgsfieldRequestId: result.request_id,
      status: 'queued',
      updatedAt: FieldValue.serverTimestamp(),
    });

    return NextResponse.json({ requestId: result.request_id });
  } catch (error) {
    console.error('Error processing lip-sync job:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
