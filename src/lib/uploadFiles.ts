import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { doc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { storage, db } from './firebase';
import { v4 as uuidv4 } from 'uuid';

export interface UploadProgress {
  videoProgress: number;
  audioProgress: number;
}

export async function uploadAndCreateJob(
  videoFile: File,
  audioFile: File,
  onProgress: (progress: UploadProgress) => void
): Promise<string> {
  const jobId = uuidv4();
  const videoPath = `uploads/${jobId}/video/${videoFile.name}`;
  const audioPath = `uploads/${jobId}/audio/${audioFile.name}`;

  // Create job document first
  await setDoc(doc(db, 'jobs', jobId), {
    id: jobId,
    videoPath,
    audioPath,
    videoName: videoFile.name,
    audioName: audioFile.name,
    status: 'uploading',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  // Upload both files concurrently
  const progress: UploadProgress = { videoProgress: 0, audioProgress: 0 };

  const uploadFile = (file: File, path: string, key: keyof UploadProgress) =>
    new Promise<void>((resolve, reject) => {
      const storageRef = ref(storage, path);
      const task = uploadBytesResumable(storageRef, file);

      task.on(
        'state_changed',
        (snapshot) => {
          progress[key] = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
          onProgress({ ...progress });
        },
        reject,
        () => resolve()
      );
    });

  await Promise.all([
    uploadFile(videoFile, videoPath, 'videoProgress'),
    uploadFile(audioFile, audioPath, 'audioProgress'),
  ]);

  // Update status to queued after upload
  await updateDoc(doc(db, 'jobs', jobId), {
    status: 'queued',
    updatedAt: serverTimestamp(),
  });

  return jobId;
}
