import { useRef, useState } from 'react';
import { UploadCloud, FileText, Trash2, CheckCircle2, AlertCircle, Eye } from 'lucide-react';
import { cn, formatFileSize } from '@/lib/utils';
import { env } from '@/config/env';
import { Button } from './Button';

export interface UploadedFilePreview {
  id: string;
  fileName: string;
  sizeBytes: number;
  mimeType: string;
  progress: number;
  status: 'uploading' | 'success' | 'error';
  errorMessage?: string;
}

const DEFAULT_ALLOWED_EXTS = ['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.png', '.jpg', '.jpeg'];

export interface FileUploadDropzoneProps {
  label?: string;
  allowedExtensions?: string[];
  maxSizeMb?: number;
  multiple?: boolean;
  onUploadFile: (file: File, onProgress: (pct: number) => void) => Promise<{ id: string; fileName: string }>;
  onRemove?: (id: string) => void;
  existingFiles?: { id: string; fileName: string; sizeBytes: number; mimeType?: string }[];
  className?: string;
}

export function FileUploadDropzone({
  label = 'Upload Supporting Documents',
  allowedExtensions = DEFAULT_ALLOWED_EXTS,
  maxSizeMb = env.maxUploadMb,
  multiple = true,
  onUploadFile,
  onRemove,
  existingFiles = [],
  className,
}: FileUploadDropzoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploads, setUploads] = useState<UploadedFilePreview[]>([]);
  const [previewName, setPreviewName] = useState<string | null>(null);

  const validateFile = (file: File): string | null => {
    const ext = `.${file.name.split('.').pop()?.toLowerCase() ?? ''}`;
    if (!allowedExtensions.includes(ext)) {
      return `File type "${ext}" is not allowed. Accepted: ${allowedExtensions.join(', ')}`;
    }
    if (file.size > maxSizeMb * 1024 * 1024) {
      return `File exceeds the ${maxSizeMb} MB limit (${formatFileSize(file.size)}).`;
    }
    return null;
  };

  const processFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);

    for (const file of files) {
      const tempId = `upload-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const validationError = validateFile(file);
      if (validationError) {
        setUploads((prev) => [
          ...prev,
          {
            id: tempId,
            fileName: file.name,
            sizeBytes: file.size,
            mimeType: file.type,
            progress: 0,
            status: 'error',
            errorMessage: validationError,
          },
        ]);
        continue;
      }

      setUploads((prev) => [
        ...prev,
        {
          id: tempId,
          fileName: file.name,
          sizeBytes: file.size,
          mimeType: file.type,
          progress: 15,
          status: 'uploading',
        },
      ]);

      try {
        const result = await onUploadFile(file, (pct) => {
          setUploads((prev) =>
            prev.map((u) => (u.id === tempId ? { ...u, progress: pct } : u)),
          );
        });
        setUploads((prev) =>
          prev.map((u) =>
            u.id === tempId ? { ...u, id: result.id, progress: 100, status: 'success' } : u,
          ),
        );
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Upload failed. Please retry.';
        setUploads((prev) =>
          prev.map((u) =>
            u.id === tempId ? { ...u, status: 'error', errorMessage: message } : u,
          ),
        );
      }
    }

    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <div className={cn('space-y-3', className)}>
      {label && <p className="text-xs font-medium text-slate-700">{label}</p>}

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          void processFiles(e.dataTransfer.files);
        }}
        className={cn(
          'rounded-xl border-2 border-dashed p-5 text-center transition-colors',
          isDragging
            ? 'border-teal-500 bg-teal-50/50'
            : 'border-slate-300 bg-slate-50/60 hover:border-slate-400',
        )}
      >
        <input
          ref={inputRef}
          type="file"
          multiple={multiple}
          accept={allowedExtensions.join(',')}
          onChange={(e) => void processFiles(e.target.files)}
          className="sr-only"
          aria-label={label}
        />
        <UploadCloud className="h-7 w-7 mx-auto text-slate-400 mb-2" />
        <p className="text-sm font-medium text-slate-700">
          Drag and drop files here, or{' '}
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="text-teal-700 font-semibold hover:underline cursor-pointer"
          >
            browse from device
          </button>
        </p>
        <p className="text-xs text-slate-500 mt-1">
          Allowed: {allowedExtensions.join(', ')} · Max {maxSizeMb} MB per file · Private encrypted storage
        </p>
      </div>

      {/* Existing + Newly Uploaded Files */}
      {(existingFiles.length > 0 || uploads.length > 0) && (
        <ul className="space-y-2">
          {existingFiles.map((file) => (
            <li
              key={file.id}
              className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <FileText className="h-4 w-4 text-navy-700 shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-900 truncate">{file.fileName}</p>
                  <p className="text-[11px] text-slate-500">{formatFileSize(file.sizeBytes)} · Uploaded</p>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <Button
                  size="xs"
                  variant="ghost"
                  onClick={() => setPreviewName(file.fileName)}
                  aria-label={`Preview ${file.fileName}`}
                >
                  <Eye className="h-3.5 w-3.5" />
                </Button>
                {onRemove && (
                  <Button
                    size="xs"
                    variant="ghost"
                    className="text-rose-600 hover:bg-rose-50"
                    onClick={() => onRemove(file.id)}
                    aria-label={`Remove ${file.fileName}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>
            </li>
          ))}

          {uploads.map((item) => (
            <li
              key={item.id}
              className={cn(
                'rounded-lg border px-3.5 py-2.5',
                item.status === 'error'
                  ? 'border-rose-200 bg-rose-50/50'
                  : 'border-slate-200 bg-white',
              )}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  {item.status === 'error' ? (
                    <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
                  ) : item.status === 'success' ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  ) : (
                    <FileText className="h-4 w-4 text-teal-600 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-900 truncate">{item.fileName}</p>
                    <p className="text-[11px] text-slate-500">
                      {formatFileSize(item.sizeBytes)}
                      {item.status === 'uploading' && ` · Uploading ${item.progress}%`}
                      {item.status === 'success' && ' · Verified & uploaded'}
                    </p>
                    {item.errorMessage && (
                      <p className="text-[11px] text-rose-600 font-medium mt-0.5">{item.errorMessage}</p>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setUploads((prev) => prev.filter((u) => u.id !== item.id));
                    if (item.status === 'success') onRemove?.(item.id);
                  }}
                  aria-label={`Remove ${item.fileName}`}
                  className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              {item.status === 'uploading' && (
                <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full bg-teal-600 transition-all duration-200"
                    style={{ width: `${item.progress}%` }}
                  />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {previewName && (
        <div className="rounded-lg border border-teal-200 bg-teal-50/50 px-3.5 py-2.5 flex items-center justify-between text-xs text-teal-900">
          <span>Document preview requested for <strong>{previewName}</strong> (signed URL served via backend).</span>
          <button
            type="button"
            onClick={() => setPreviewName(null)}
            className="font-semibold underline cursor-pointer ml-3"
          >
            Dismiss
          </button>
        </div>
      )}
    </div>
  );
}
