import { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { Camera, Pin, Plus, Trash2, X } from 'lucide-react';
import { usePlanner } from '../context/PlannerContext';
import { EmptyState, SoftModal } from '../components/ui/Primitives';
import type { VisionItem } from '../types';

function compressImageFile(file: File, maxDim = 720, quality = 0.8): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Canvas unavailable'));
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function PolaroidArt({
  item,
  onUploadPhoto,
  onRemovePhoto,
}: {
  item: VisionItem;
  onUploadPhoto: (file: File) => void;
  onRemovePhoto: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [c1, c2, c3] = item.palette;

  return (
    <div
      className="relative h-[160px] w-full overflow-hidden rounded-[6px]"
      style={{ background: `linear-gradient(160deg, ${c2} 0%, ${c1} 72%)` }}
    >
      {item.photoUrl ? (
        <img
          src={item.photoUrl}
          alt={item.title}
          className="h-full w-full object-cover"
        />
      ) : (
        <svg viewBox="0 0 260 150" className="h-full w-full" preserveAspectRatio="none">
          {item.motif === 'moon' && (
            <>
              <circle cx="200" cy="40" r="22" fill={c3} />
              <circle cx="209" cy="36" r="18" fill={c2} />
              {[40, 82, 128, 156, 232].map((x, i) => (
                <circle key={i} cx={x} cy={24 + (i % 3) * 18} r="2" fill="#fff6d6" />
              ))}
            </>
          )}
          {item.motif !== 'moon' && (
            <circle cx="192" cy="44" r="24" fill={item.motif === 'sun' ? '#fff3c4' : '#ffffff'} opacity="0.72" />
          )}
          <path d="M0 105 C 65 70, 140 120, 260 84 L260 150 L0 150 Z" fill={c3} opacity="0.52" />
          <path d="M0 122 C 95 102, 180 132, 260 112 L260 150 L0 150 Z" fill={c3} opacity="0.82" />
        </svg>
      )}

      <span className="absolute left-2.5 top-2.5 rounded-full bg-white/80 px-2.5 py-0.5 text-[10.5px] font-semibold text-[#3a2f28] backdrop-blur-sm">
        {item.category}
      </span>

      {/* Upload / Replace / Remove Photo Controls */}
      <div className="absolute right-2 top-2 flex items-center gap-1 opacity-85 transition sm:opacity-0 sm:group-hover:opacity-100">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          aria-label={`Upload photo for ${item.title}`}
          title={item.photoUrl ? 'Replace photo' : 'Upload photo'}
          className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-white/85 text-[#3a2f28] shadow-sm backdrop-blur-sm transition hover:bg-white"
        >
          <Camera className="h-3.5 w-3.5" />
        </button>
        {item.photoUrl && (
          <button
            type="button"
            onClick={onRemovePhoto}
            aria-label={`Remove photo for ${item.title}`}
            title="Restore painted scene"
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-white/85 text-[#8c3d3d] shadow-sm backdrop-blur-sm transition hover:bg-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onUploadPhoto(f);
          e.target.value = '';
        }}
      />
    </div>
  );
}

export function VisionPage() {
  const { state, addVisionItem, updateVisionItem, deleteVisionItem, addNote, updateNote, deleteNote, notify } = usePlanner();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [nextStep, setNextStep] = useState('');
  const [category, setCategory] = useState('Dream');
  const [photoPreview, setPhotoPreview] = useState<string | undefined>(undefined);
  const [newNoteTitle, setNewNoteTitle] = useState('');
  const modalFileRef = useRef<HTMLInputElement>(null);

  const handlePhotoFile = async (file: File, onDone: (dataUrl: string) => void) => {
    try {
      const compressed = await compressImageFile(file);
      onDone(compressed);
    } catch {
      notify('Could not read that image. Please try another photo.');
    }
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addVisionItem({
      title: title.trim(),
      nextStep: nextStep.trim() || 'Start with one small step',
      progress: 12,
      palette: ['#f6dde5', '#dfeaf5', '#ad4a67'],
      tilt: (Math.random() - 0.5) * 4,
      motif: 'sun',
      category: category.trim() || 'Dream',
      photoUrl: photoPreview,
    });
    setTitle('');
    setNextStep('');
    setPhotoPreview(undefined);
    setOpen(false);
  };

  return (
    <div className="space-y-8">
      <header className="soft-card flex flex-col justify-between gap-4 p-6 md:flex-row md:items-center md:p-8">
        <div>
          <p className="font-hand text-[22px] text-[var(--accent)]">Remember what you wanted?</p>
          <h1 className="font-display text-[36px] leading-[1.06] text-[var(--ink)] md:text-[46px]">
            Pin it up, give it a next step.
          </h1>
          <p className="mt-1.5 text-[14.5px] text-[var(--ink-2)]">
            A calm Polaroid board — hover any card to upload your own photo from your camera roll.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="btn-lit inline-flex shrink-0 cursor-pointer items-center gap-1.5 px-5 py-2.5 text-[14px]"
        >
          <Plus className="h-4 w-4" /> Pin a vision
        </button>
      </header>

      {/* Tilted Polaroid Board */}
      {state.visionItems.length === 0 ? (
        <div className="soft-card">
          <EmptyState
            title="Your Polaroid wall is waiting"
            message="Pin a dream, upload a photo that makes you smile, and give it one tiny next step."
            action={
              <button
                type="button"
                onClick={() => setOpen(true)}
                className="btn-lit inline-flex cursor-pointer items-center gap-1.5 px-5 py-2 text-[13.5px]"
              >
                <Plus className="h-4 w-4" /> Pin your first vision
              </button>
            }
          />
        </div>
      ) : (
        <section className="grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3">
          {state.visionItems.map((item) => (
            <motion.article
              key={item.id}
              whileHover={{ rotate: 0, y: -6, scale: 1.02 }}
              style={{ rotate: item.tilt }}
              transition={{ type: 'spring', stiffness: 260, damping: 22 }}
              className="polaroid group relative flex flex-col"
            >
              <PolaroidArt
                item={item}
                onUploadPhoto={(file) =>
                  handlePhotoFile(file, (url) => {
                    updateVisionItem(item.id, { photoUrl: url });
                    notify(`Updated photo for "${item.title}"`);
                  })
                }
                onRemovePhoto={() => {
                  updateVisionItem(item.id, { photoUrl: undefined });
                  notify('Restored painted scene');
                }}
              />
              <div className="mt-3 flex items-start justify-between gap-2 px-1">
                <div>
                  <h2 className="font-serif text-[24px] leading-tight text-[#3a2f28]">{item.title}</h2>
                  <p className="mt-0.5 text-[12.5px] text-[#706256]">{item.nextStep}</p>
                </div>
                <button
                  type="button"
                  onClick={() => deleteVisionItem(item.id)}
                  className="cursor-pointer rounded p-1 text-[#a89b8f] opacity-0 transition hover:text-[#c95c5c] group-hover:opacity-100"
                  aria-label={`Remove ${item.title}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="mt-3 px-1">
                <div className="mb-1 flex justify-between text-[11px] font-semibold text-[#706256]">
                  <span>Progress</span>
                  <span className="tabular">{item.progress}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={item.progress}
                  onChange={(e) => updateVisionItem(item.id, { progress: Number(e.target.value) })}
                  className="liferoom-range h-1.5"
                />
              </div>
            </motion.article>
          ))}
        </section>
      )}

      {/* Cozy Notes Pad */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-serif text-[30px] text-[var(--ink)]">Notes</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newNoteTitle.trim()) return;
              addNote(newNoteTitle, '');
              setNewNoteTitle('');
            }}
            className="flex gap-2"
          >
            <input
              value={newNoteTitle}
              onChange={(e) => setNewNoteTitle(e.target.value)}
              placeholder="New note title…"
              className="rounded-xl border border-[var(--line)] bg-[var(--surface-solid)] px-3.5 py-2 text-[13.5px] text-[var(--ink)]"
            />
            <button
              type="submit"
              className="cursor-pointer rounded-xl bg-[var(--accent)] px-4 py-2 text-[13px] font-semibold text-[var(--accent-ink)]"
            >
              + Note
            </button>
          </form>
        </div>

        {state.notes.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-[var(--line-strong)] bg-[var(--surface)] p-6 text-center text-[13.5px] text-[var(--ink-2)]">
            No notes yet — tuck a list, recipe, or gentle reminder above.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {state.notes.map((n) => (
              <div key={n.id} className="soft-card p-5" style={{ background: 'var(--cream-paper)' }}>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <input
                    value={n.title}
                    onChange={(e) => updateNote(n.id, { title: e.target.value })}
                    className="flex-1 bg-transparent font-serif text-[23px] text-[var(--ink)] outline-none"
                  />
                  {n.pinned && <Pin className="h-3.5 w-3.5 text-[var(--accent)]" />}
                  <button
                    type="button"
                    onClick={() => deleteNote(n.id)}
                    aria-label={`Delete note ${n.title}`}
                    className="cursor-pointer rounded p-1 text-[var(--ink-3)] hover:text-[#c96767]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <textarea
                  rows={4}
                  value={n.body}
                  onChange={(e) => updateNote(n.id, { body: e.target.value })}
                  placeholder="Write a soft note…"
                  className="w-full resize-none bg-transparent text-[13.5px] leading-relaxed text-[var(--ink-2)] outline-none"
                />
              </div>
            ))}
          </div>
        )}
      </section>

      <SoftModal
        open={open}
        onClose={() => {
          setOpen(false);
          setPhotoPreview(undefined);
        }}
        title="Pin something you want"
      >
        <form onSubmit={handleAdd} className="space-y-3.5">
          {/* Photo Picker */}
          <div>
            <input
              ref={modalFileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handlePhotoFile(f, (url) => setPhotoPreview(url));
                e.target.value = '';
              }}
            />
            {photoPreview ? (
              <div className="relative overflow-hidden rounded-2xl border border-[var(--line)]">
                <img src={photoPreview} alt="Preview" className="h-40 w-full object-cover" />
                <button
                  type="button"
                  onClick={() => setPhotoPreview(undefined)}
                  aria-label="Remove selected photo"
                  className="absolute right-2 top-2 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-white/90 text-[#8c3d3d] shadow"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => modalFileRef.current?.click()}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-[var(--line-strong)] bg-[var(--surface-2)]/60 py-5 text-[13.5px] font-semibold text-[var(--ink-2)] transition hover:border-[var(--accent)] hover:text-[var(--ink)]"
              >
                <Camera className="h-4.5 w-4.5" /> Upload a photo (optional)
              </button>
            )}
          </div>

          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Morning cottage, Kyoto autumn…"
            className="w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3.5 py-2.5 text-[14px] text-[var(--ink)]"
          />
          <input
            value={nextStep}
            onChange={(e) => setNextStep(e.target.value)}
            placeholder="One tiny next step"
            className="w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3.5 py-2.5 text-[14px] text-[var(--ink)]"
          />
          <input
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="Category (Travel, Home, Rest…)"
            className="w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3.5 py-2.5 text-[14px] text-[var(--ink)]"
          />
          <button type="submit" className="btn-lit w-full cursor-pointer py-2.5 text-[14px]">
            Pin to board
          </button>
        </form>
      </SoftModal>
    </div>
  );
}
