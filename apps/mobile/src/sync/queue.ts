/**
 * Offline-First Capture & Sync Queue (Scaffold).
 *
 * Flow:
 * 1. Worker snaps receipt / records voice note (works with zero cell signal).
 * 2. Local SQLite stores the EvidenceItem + enqueueUpload() pushes to upload_queue.
 * 3. When online, flushUploadQueue() requests a presigned URL, uploads compressed media,
 *    and calls POST /api/agent/process to trigger the small Flash-class AI agent.
 * 4. Extracted line items & 1-tap Clarification Cards sync back into SQLite.
 */
export interface QueuedCapture {
  id: string;
  evidenceId: string;
  jobId: string;
  mediaType: "receipt_photo" | "work_photo" | "voice_note";
  localUri: string;
}

export async function flushUploadQueue(params: {
  apiBaseUrl: string;
  authToken: string;
  pendingItems: QueuedCapture[];
  onStatusChange?: (evidenceId: string, status: "uploading" | "processing" | "ready" | "failed") => void;
}): Promise<void> {
  for (const item of params.pendingItems) {
    try {
      params.onStatusChange?.(item.evidenceId, "uploading");
      // TODO(Phase 2): Upload localUri to Supabase Storage / R2 presigned URL
      params.onStatusChange?.(item.evidenceId, "processing");

      const response = await fetch(`${params.apiBaseUrl}/api/agent/process`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${params.authToken}`
        },
        body: JSON.stringify({
          evidenceId: item.evidenceId,
          jobId: item.jobId,
          mediaType: item.mediaType
        })
      });

      if (!response.ok) {
        throw new Error(`Agent process failed with status ${response.status}`);
      }

      params.onStatusChange?.(item.evidenceId, "ready");
    } catch {
      params.onStatusChange?.(item.evidenceId, "failed");
    }
  }
}
