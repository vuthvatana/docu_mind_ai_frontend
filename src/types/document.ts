export type IndexingStatus = "processing" | "indexed" | "failed";

/** One uploaded document (mirrors backend/schemas/documents.py). */
export interface DocumentInfo {
  id: string;
  filename: string;
  file_type: "pdf" | "txt" | "docx" | "pptx" | "md" | "csv";
  size_bytes: number;
  page_count: number | null;
  chunk_count: number;
  status: IndexingStatus;
  /** 0-100 while the document is being processed. */
  progress: number;
  /** ISO 8601 timestamp (UTC). */
  uploaded_at: string;
  error: string | null;
  /** The folder it is in; null when it is in no folder. */
  folder: string | null;
  /** Shared by the admin with everyone: it can be used, but not changed. */
  shared: boolean;
}

/** Response of GET /api/documents. */
export interface DocumentListResponse {
  documents: DocumentInfo[];
  max_upload_mb: number;
  allowed_extensions: string[];
}

/** Response of DELETE /api/documents/{id}. */
export interface DeleteResponse {
  id: string;
  deleted: boolean;
  message: string;
}

/** What the useDocuments hook gives to the components. */
export interface DocumentsState {
  documents: DocumentInfo[];
  maxUploadMb: number;
  /** File extensions the backend accepts, such as ".pdf". */
  allowedExtensions: string[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  upload: (
    file: File,
    onProgress?: (percent: number) => void,
  ) => Promise<DocumentInfo>;
  remove: (id: string) => Promise<void>;
  /** Put a document in a folder (a new name makes one), or take it out with null. */
  moveToFolder: (id: string, folder: string | null) => Promise<void>;
  renameFolder: (name: string, newName: string) => Promise<void>;
  /** Remove a folder. Its documents stay, outside any folder. */
  removeFolder: (name: string) => Promise<void>;
}

/** Response of the folder endpoints: the folder now, and how many documents changed. */
export interface FolderResponse {
  folder: string | null;
  documents: number;
}
