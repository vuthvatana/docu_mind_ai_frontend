import { useCallback, useEffect, useState } from "react";

import { api, getErrorMessage } from "../services/api";
import type { DocumentInfo, DocumentsState } from "../types/document";

const PROCESSING_POLL_MS = 1_500;
const RETRY_POLL_MS = 5_000;

/**
 * Loads the document list, and keeps it fresh while something is processing
 * (or while the backend cannot be reached).
 */
export function useDocuments(): DocumentsState {
  const [documents, setDocuments] = useState<DocumentInfo[]>([]);
  const [maxUploadMb, setMaxUploadMb] = useState(20);
  const [allowedExtensions, setAllowedExtensions] = useState([".pdf", ".txt"]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const result = await api.listDocuments();
      setDocuments(result.documents);
      setMaxUploadMb(result.max_upload_mb);
      setAllowedExtensions(result.allowed_extensions);
      setError(null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const hasProcessing = documents.some((doc) => doc.status === "processing");
  const hasError = error !== null;

  useEffect(() => {
    if (!hasProcessing && !hasError) return;
    const timer = window.setInterval(
      () => void refresh(),
      hasProcessing ? PROCESSING_POLL_MS : RETRY_POLL_MS,
    );
    return () => window.clearInterval(timer);
  }, [hasProcessing, hasError, refresh]);

  const upload = useCallback(
    async (file: File, onProgress?: (percent: number) => void) => {
      const doc = await api.uploadDocument(file, onProgress);
      setDocuments((current) => [doc, ...current.filter((item) => item.id !== doc.id)]);
      return doc;
    },
    [],
  );

  const remove = useCallback(async (id: string) => {
    await api.deleteDocument(id);
    setDocuments((current) => current.filter((doc) => doc.id !== id));
  }, []);

  const moveToFolder = useCallback(async (id: string, folder: string | null) => {
    const moved = await api.moveDocument(id, folder);
    setDocuments((current) => current.map((doc) => (doc.id === id ? moved : doc)));
  }, []);

  const renameFolder = useCallback(async (name: string, newName: string) => {
    const result = await api.renameFolder(name, newName);
    setDocuments((current) =>
      current.map((doc) => (doc.folder === name ? { ...doc, folder: result.folder } : doc)),
    );
  }, []);

  const removeFolder = useCallback(async (name: string) => {
    await api.removeFolder(name);
    setDocuments((current) =>
      current.map((doc) => (doc.folder === name ? { ...doc, folder: null } : doc)),
    );
  }, []);

  return {
    documents,
    maxUploadMb,
    allowedExtensions,
    loading,
    error,
    refresh,
    upload,
    remove,
    moveToFolder,
    renameFolder,
    removeFolder,
  };
}
