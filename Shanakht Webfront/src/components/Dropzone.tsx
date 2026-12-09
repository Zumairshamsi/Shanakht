import React, { useRef, useState } from 'react';
import { AlertCircle, Upload } from 'lucide-react';
import { detectModality } from '../services/mediaInspector';

interface DropzoneProps {
  onFileSelected: (file: File) => void;
  disabled?: boolean;
}

const MAX_FILE_SIZE_BYTES = 8 * 1024 * 1024;

export function Dropzone({ onFileSelected, disabled = false }: DropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    setError(null);
    if (file.size > MAX_FILE_SIZE_BYTES) {
      setError('This file is larger than 8 MB');
      return;
    }
    const modality = detectModality(file);
    if (modality !== 'image' && modality !== 'audio') {
      setError('Use an image or audio file');
      return;
    }
    onFileSelected(file);
  };

  const open = () => !disabled && inputRef.current?.click();

  return (
    <div className="flex flex-col gap-3">
      <div
        role="button"
        tabIndex={0}
        aria-label="Upload a suspect file"
        onClick={open}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            open();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          if (!disabled) handleFile(e.dataTransfer.files?.[0]);
        }}
        className={`rounded-xl border border-dashed px-6 py-10 flex flex-col items-center text-center gap-3 cursor-pointer transition-colors ${
          isDragging ? 'border-accent-ink bg-fg/[0.05]' : 'border-line-strong hover:bg-fg/[0.03]'
        } ${disabled ? 'opacity-50 pointer-events-none' : ''}`}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/*,audio/*"
          className="hidden"
          onChange={(e) => {
            handleFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
        <span className="w-10 h-10 rounded-[10px] bg-fg/[0.06] shadow-[inset_0_0_0_1px_var(--line)] flex items-center justify-center text-fg-2">
          <Upload size={18} strokeWidth={1.5} />
        </span>
        <div className="flex flex-col gap-1">
          <p className="text-[15px] font-medium text-fg">Drop an image or audio file</p>
          <p className="text-[14px] text-fg-2">
            or <span className="text-fg underline underline-offset-4 decoration-line-strong">browse files</span>
          </p>
        </div>
        <p className="font-mono text-[12px] text-fg-3">PNG JPG WEBP · WAV MP3 M4A · up to 8 MB</p>
      </div>

      {error && (
        <p role="alert" className="flex items-center gap-2 text-[13px] text-bad">
          <AlertCircle size={16} strokeWidth={1.5} className="shrink-0" />
          {error}
        </p>
      )}
    </div>
  );
}
