import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { BookOpen, Globe, ImagePlus, Layers, StickyNote, Type } from 'lucide-react';
import { BottomSheet } from './BottomSheet';
import { STICKY_COLORS } from '../utils/color';
import { normalizeEmbedUrl } from '../utils/url';
import type { BackgroundMode } from '../types/board';

interface AddSheetProps {
  open: boolean;
  bgMode: BackgroundMode;
  onAddText: () => void;
  onAddSticky: (bgColor: string) => void;
  onInsertImage: (dataUrl: string) => void;
  onSetBackgroundPhoto: (dataUrl: string) => void;
  onSetBackgroundWebpage: (url: string) => void;
  onUseSampleBackground: () => void;
  onClearBackgroundContent: () => void;
  onClose: () => void;
}

export function AddSheet({
  open,
  bgMode,
  onAddText,
  onAddSticky,
  onInsertImage,
  onSetBackgroundPhoto,
  onSetBackgroundWebpage,
  onUseSampleBackground,
  onClearBackgroundContent,
  onClose,
}: AddSheetProps) {
  const imageInputRef = useRef<HTMLInputElement>(null);
  const bgInputRef = useRef<HTMLInputElement>(null);
  const [urlInput, setUrlInput] = useState('');
  const [urlError, setUrlError] = useState('');

  const readFile = (file: File | undefined, cb: (dataUrl: string) => void) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        cb(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleLoadUrl = (e: FormEvent) => {
    e.preventDefault();
    const normalized = normalizeEmbedUrl(urlInput);
    if (!normalized) {
      setUrlError('Enter a valid webpage address, like wikipedia.org');
      return;
    }
    setUrlError('');
    onSetBackgroundWebpage(normalized);
  };

  return (
    <BottomSheet open={open} title="Add to Board" onClose={onClose}>
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onAddText}
            className="flex min-h-[70px] flex-col items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.05] px-3 text-sm font-medium text-white transition-colors hover:bg-white/12 active:scale-[0.97]"
          >
            <Type className="h-5 w-5 text-[#00d2ff]" strokeWidth={2} />
            <span>Text</span>
          </button>

          <button
            type="button"
            onClick={() => imageInputRef.current?.click()}
            className="flex min-h-[70px] flex-col items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.05] px-3 text-sm font-medium text-white transition-colors hover:bg-white/12 active:scale-[0.97]"
          >
            <ImagePlus className="h-5 w-5 text-[#4ade80]" strokeWidth={2} />
            <span>Insert Image</span>
          </button>
        </div>

        {/* Sticky Note Picker */}
        <div className="rounded-xl bg-white/[0.04] p-3.5">
          <div className="mb-2.5 flex items-center gap-2 text-xs font-medium text-[#cbd5e1]">
            <StickyNote className="h-4 w-4 text-[#fde047]" strokeWidth={2} />
            <span>Sticky Note</span>
          </div>
          <div className="grid grid-cols-5 gap-2">
            {STICKY_COLORS.map((note) => (
              <button
                key={note.name}
                type="button"
                onClick={() => onAddSticky(note.bg)}
                aria-label={`Add ${note.name} sticky note`}
                title={`${note.name} note`}
                className="flex h-11 items-end justify-end rounded-lg border border-black/10 p-1.5 shadow-sm transition-transform hover:scale-105 active:scale-90"
                style={{ backgroundColor: note.bg }}
              >
                <span className="h-2 w-2 rounded-sm bg-black/15" aria-hidden="true" />
              </button>
            ))}
          </div>
        </div>

        {/* Live Interactive Background Content */}
        <div className="flex flex-col gap-2.5 rounded-xl border border-white/10 bg-white/[0.04] p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-white">Interactive Background</span>
            {bgMode !== 'none' && (
              <button
                type="button"
                onClick={onClearBackgroundContent}
                className="text-xs font-medium text-[#ff6b78] hover:underline"
              >
                Remove
              </button>
            )}
          </div>

          <form onSubmit={handleLoadUrl} className="flex items-center gap-2">
            <label htmlFor="bg-webpage-url" className="sr-only">
              Webpage URL
            </label>
            <div className="relative flex-1">
              <Globe className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#98a6b3]" />
              <input
                id="bg-webpage-url"
                type="text"
                inputMode="url"
                placeholder="Paste website URL..."
                value={urlInput}
                onChange={(e) => {
                  setUrlInput(e.target.value);
                  if (urlError) setUrlError('');
                }}
                className="min-h-[42px] w-full rounded-xl border border-white/15 bg-black/25 pl-9 pr-3 text-xs text-white placeholder-[#7f8fa6] focus:border-[#00d2ff] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="min-h-[42px] shrink-0 rounded-xl bg-[#00d2ff] px-3.5 text-xs font-semibold text-[#0b1318] transition-all hover:brightness-105 active:scale-95"
            >
              Load
            </button>
          </form>
          {urlError && <p className="text-[11px] text-[#ff6b78]">{urlError}</p>}

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onUseSampleBackground}
              className={`flex min-h-[46px] items-center justify-center gap-2 rounded-xl border px-2.5 text-xs font-medium transition-colors active:scale-[0.98] ${
                bgMode === 'sample'
                  ? 'border-[#00d2ff]/60 bg-[#00d2ff]/16 text-[#00d2ff]'
                  : 'border-white/12 bg-white/[0.05] text-white hover:bg-white/10'
              }`}
            >
              <BookOpen className="h-4 w-4 shrink-0" strokeWidth={2} />
              <span className="truncate">Sample Page</span>
            </button>

            <button
              type="button"
              onClick={() => bgInputRef.current?.click()}
              className={`flex min-h-[46px] items-center justify-center gap-2 rounded-xl border px-2.5 text-xs font-medium transition-colors active:scale-[0.98] ${
                bgMode === 'photo'
                  ? 'border-[#00d2ff]/60 bg-[#00d2ff]/16 text-[#00d2ff]'
                  : 'border-white/12 bg-white/[0.05] text-white hover:bg-white/10'
              }`}
            >
              <Layers className="h-4 w-4 shrink-0" strokeWidth={2} />
              <span className="truncate">Photo / Shot</span>
            </button>
          </div>
          <p className="text-[11px] leading-snug text-[#98a6b3]">
            Use Interact on the floating menu to tap or scroll content underneath your ink. Some
            websites block embedding inside browsers.
          </p>
        </div>

        <input
          ref={imageInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            readFile(e.target.files?.[0], onInsertImage);
            e.target.value = '';
          }}
        />
        <input
          ref={bgInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            readFile(e.target.files?.[0], onSetBackgroundPhoto);
            e.target.value = '';
          }}
        />
      </div>
    </BottomSheet>
  );
}
