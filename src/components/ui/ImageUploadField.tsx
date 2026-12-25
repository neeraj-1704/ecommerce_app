import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { ImagePlus, Link2, Trash2, Upload } from 'lucide-react';
import { cn } from '../../lib/utils';

interface ImageUploadFieldProps {
  value: string;
  onChange: (nextValue: string) => void;
  error?: string;
}

const MAX_FILE_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB

/**
 * Reusable file upload field with instant live preview, drag-and-drop support,
 * file validation (type & max 2MB), and fallback URL input mode.
 */
export function ImageUploadField({ value, onChange, error }: ImageUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [showUrlInput, setShowUrlInput] = useState(false);

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    setUploadError(null);

    if (!file.type.startsWith('image/')) {
      setUploadError('Please select a valid image file (PNG, JPG, or WebP).');
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setUploadError('Image must be smaller than 2 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChange(reader.result);
      }
    };
    reader.onerror = () => {
      setUploadError('Could not read the selected file.');
    };
    reader.readAsDataURL(file);
  };

  const onFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    handleFile(e.target.files?.[0]);
    e.target.value = '';
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    handleFile(e.dataTransfer.files?.[0]);
  };

  const displayError = uploadError || error;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="block text-sm font-medium text-stone-700 dark:text-stone-300">
          Product image
        </label>
        <button
          type="button"
          onClick={() => setShowUrlInput((prev) => !prev)}
          className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
        >
          <Link2 className="h-3.5 w-3.5" />
          {showUrlInput ? 'Hide URL input' : 'Use image URL instead'}
        </button>
      </div>

      {/* Drag & drop / upload preview area */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={onDrop}
        className={cn(
          'flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed p-4 transition-colors sm:flex-row sm:justify-start',
          isDragging
            ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/40'
            : displayError
              ? 'border-rose-400 bg-rose-50/30 dark:border-rose-600'
              : 'border-stone-300 bg-stone-50/70 dark:border-stone-700 dark:bg-stone-800/40'
        )}
      >
        {/* Live image preview */}
        {value ? (
          <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-stone-200 bg-white dark:border-stone-700">
            <img
              src={value}
              alt="Product preview"
              className="h-full w-full object-cover"
            />
            <button
              type="button"
              onClick={() => onChange('')}
              aria-label="Remove image"
              className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-stone-900/75 text-white transition-colors hover:bg-rose-600"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          </div>
        ) : (
          <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-xl border border-stone-200 bg-white text-stone-400 dark:border-stone-700 dark:bg-stone-900">
            <ImagePlus className="h-7 w-7" />
          </div>
        )}

        <div className="flex-1 text-center sm:text-left">
          <p className="text-xs font-semibold text-stone-800 dark:text-stone-200">
            Drag &amp; drop an image here, or browse from your device
          </p>
          <p className="mt-0.5 text-[11px] text-stone-500 dark:text-stone-400">
            PNG, JPG, or WebP • Max 2 MB • Instant preview
          </p>
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            onChange={onFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="mt-2.5 inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-800 shadow-sm transition-colors hover:bg-stone-50 dark:border-stone-600 dark:bg-stone-900 dark:text-stone-100 dark:hover:bg-stone-800"
          >
            <Upload className="h-3.5 w-3.5 text-emerald-600" />
            {value ? 'Change image' : 'Choose file'}
          </button>
        </div>
      </div>

      {showUrlInput && (
        <input
          type="url"
          value={value.startsWith('data:') ? '' : value}
          onChange={(e) => {
            setUploadError(null);
            onChange(e.target.value);
          }}
          placeholder="https://images.unsplash.com/..."
          className="h-10 w-full rounded-xl border border-stone-300 bg-white px-3.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-emerald-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
        />
      )}

      {displayError && (
        <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{displayError}</p>
      )}
    </div>
  );
}
