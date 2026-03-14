import { NextRequest, NextResponse } from 'next/server';
import { getLipSyncStatus } from '@/lib/higgsfield';
import { getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';

if (getApps().length === 0) {
  initializeApp({
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  });
}

const adminDb = getFirestore();

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: jobId } = await params;

    const jobDoc = await adminDb.collection('jobs').doc(jobId).get();
    if (!jobDoc.exists) {
      return NextResponse.json({ error: 'Job not found' }, { status: 404 });
    }

    const job = jobDoc.data()!;
    if (!job.higgsfieldRequestId) {
      return NextResponse.json({ error: 'Job not yet submitted' }, { status: 400 });
    }

    if (job.status === 'completed' || job.status === 'failed') {
      return NextResponse.json({ status: job.status, resultVideoUrl: job.resultVideoUrl });
    }

    // Poll Higgsfield API
    const result = await getLipSyncStatus(job.higgsfieldRequestId);

    const updateData: Record<string, unknown> = {
      status: result.status,
      updatedAt: FieldValue.serverTimestamp(),
    };

    if (result.status === 'completed' && result.video?.[0]?.url) {
      updateData.resultVideoUrl = result.video[0].url;
    }

    if (result.status === 'failed' && result.error) {
      updateData.error = result.error;
    }

    await adminDb.collection('jobs').doc(jobId).update(updateData);

    return NextResponse.json({
      status: result.status,
      resultVideoUrl: updateData.resultVideoUrl,
      error: updateData.error,
    });
  } catch (error) {
    console.error('Error polling status:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
