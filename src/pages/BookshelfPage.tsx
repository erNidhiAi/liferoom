import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Star, Trash2 } from 'lucide-react';
import { usePlanner } from '../context/PlannerContext';
import { ProgressRing, SoftModal } from '../components/ui/Primitives';
import type { BookItem, ShelfStatus } from '../types';
import { bookshelf_cozy } from '../assets/illustrations';

const SPINE_COLORS = ['#b96973', '#6f8ea8', '#698566', '#b9935a', '#7b6b94', '#8d7362', '#c28c74'];

export function BookshelfPage() {
  const { state, addBook, updateBook, deleteBook } = usePlanner();
  const [shelf, setShelf] = useState<ShelfStatus>('reading');
  const [selectedBookId, setSelectedBookId] = useState<string>(state.books[0]?.id ?? '');
  const [addOpen, setAddOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [totalPages, setTotalPages] = useState(280);
  const [genre, setGenre] = useState('Fiction');

  const completedCount = state.books.filter((b) => b.status === 'completed').length;
  const readingBooks = state.books.filter((b) => b.status === 'reading');
  const shelfBooks = state.books.filter((b) => b.status === shelf);
  const selectedBook: BookItem | undefined =
    state.books.find((b) => b.id === selectedBookId) ?? state.books[0];

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addBook({
      title: title.trim(),
      author: author.trim() || 'Unknown author',
      status: 'reading',
      currentPage: 0,
      totalPages: Math.max(20, totalPages),
      rating: 0,
      spineColor: SPINE_COLORS[state.books.length % SPINE_COLORS.length],
      coverAccent: '#f6dde5',
      genre,
      notes: '',
      height: 128 + ((state.books.length * 9) % 24),
      width: 24 + ((state.books.length * 3) % 10),
    });
    setTitle('');
    setAuthor('');
    setAddOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="soft-card relative overflow-hidden p-6 md:p-8">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <p className="font-hand text-[22px] text-[var(--accent)]">You used to read.</p>
            <h1 className="font-display text-[36px] leading-[1.06] text-[var(--ink)] md:text-[46px]">
              Keep the book where you can see it.
            </h1>
            <p className="mt-1.5 max-w-lg text-[14.5px] text-[var(--ink-2)]">
              Log a few pages at night, watch the silk ribbon move down, and by December you’ve got a shelf.
            </p>
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="btn-lit mt-4 inline-flex cursor-pointer items-center gap-1.5 px-4 py-2 text-[13.5px]"
            >
              <Plus className="h-4 w-4" /> Shelve a book
            </button>
          </div>
          <div className="flex items-center gap-5">
            <img
              src={bookshelf_cozy}
              alt=""
              className="art-blend art-vignette hidden h-32 w-auto object-contain lg:block"
            />
            <div className="flex flex-col items-center rounded-2xl border border-[var(--line)] bg-[var(--surface-solid)] p-4">
              <ProgressRing
                value={(completedCount / Math.max(1, state.preferences.yearlyReadingGoal)) * 100}
                size={68}
                stroke={6}
                color="#c9935a"
              >
                <span className="tabular font-serif text-[22px] text-[var(--ink)]">{completedCount}</span>
              </ProgressRing>
              <span className="mt-2 text-[12px] font-semibold text-[var(--ink-2)] tabular">
                of {state.preferences.yearlyReadingGoal} this year
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Authentic Softhour Walnut Wooden Bookshelf */}
      <section className="overflow-hidden rounded-[26px] border border-[#3d2616]/50 wood-shelf-bg p-6 md:p-8">
        {/* Top Shelf: Front-facing currently reading + Cozy candle + Cat + Potted Plant */}
        <div className="relative flex flex-wrap items-end justify-between gap-6 px-2 pb-1">
          <div className="flex flex-wrap items-end gap-5">
            {readingBooks.slice(0, 2).map((book) => {
              const pct = Math.min(1, book.currentPage / Math.max(1, book.totalPages));
              return (
                <motion.button
                  key={book.id}
                  type="button"
                  whileHover={{ y: -6, rotate: -1 }}
                  onClick={() => setSelectedBookId(book.id)}
                  className={`relative flex h-[156px] w-[112px] cursor-pointer flex-col justify-between overflow-hidden rounded-r-md rounded-l-[2px] p-3 text-left shadow-2xl transition ${
                    selectedBook?.id === book.id ? 'ring-2 ring-[#ffe39f]' : ''
                  }`}
                  style={{ background: book.spineColor, color: '#fff8ef' }}
                >
                  <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-black/15" />
                  <span className="pl-1 font-serif text-[14px] leading-snug line-clamp-3">
                    {book.title}
                  </span>
                  <span className="pl-1 text-[10px] opacity-80">{book.author}</span>
                  {/* Moving Red Silk Bookmark Ribbon */}
                  <motion.div
                    className="absolute right-2.5 top-0 w-3 bg-[#d9464f] shadow-md"
                    style={{ clipPath: 'polygon(0 0, 100% 0, 100% 88%, 50% 100%, 0 88%)' }}
                    animate={{ height: `${18 + pct * 70}%` }}
                    transition={{ type: 'spring', stiffness: 180, damping: 20 }}
                  />
                </motion.button>
              );
            })}
          </div>

          {/* Cozy shelf decor: Candle with animated flame + little plant + sleeping cat silhouette */}
          <div className="hidden items-end gap-6 sm:flex">
            {/* Little potted plant */}
            <svg width="46" height="58" viewBox="0 0 46 58">
              <path d="M23 36 C16 26 8 24 8 16 C16 14 22 24 23 36Z" fill="#7aa677" />
              <path d="M23 36 C30 24 38 22 38 14 C30 14 24 22 23 36Z" fill="#8fba8c" />
              <path d="M23 36 C21 22 20 12 24 8 C28 14 26 24 23 36Z" fill="#6d996a" />
              <polygon points="12,35 34,35 30,56 16,56" fill="#c98463" />
              <rect x="10" y="32" width="26" height="5" rx="2" fill="#d99676" />
            </svg>
            {/* Glowing Candle */}
            <div className="relative flex flex-col items-center">
              <span className="animate-candle h-5 w-3 rounded-[50%_50%_50%_50%/70%_70%_30%_30%] bg-gradient-to-t from-[#ff9f3c] via-[#ffe27a] to-[#fffce3] shadow-[0_0_24px_8px_rgba(255,214,120,0.48)]" />
              <div className="h-12 w-7 rounded-t-[3px] bg-gradient-to-r from-[#f0e4cd] via-[#fff8eb] to-[#e4d5bc] shadow-inner" />
              <div className="h-2.5 w-9 rounded-b-sm bg-[#8a6d43]" />
            </div>
            {/* Sleeping Black Cat with warm eyes */}
            <svg width="58" height="44" viewBox="0 0 58 44">
              <ellipse cx="28" cy="30" rx="18" ry="12" fill="#1b1817" />
              <circle cx="15" cy="20" r="8.5" fill="#1b1817" />
              <polygon points="8,16 10,7 16,13" fill="#1b1817" />
              <polygon points="15,13 21,6 22,16" fill="#1b1817" />
              <circle cx="12.5" cy="19.5" r="1.4" fill="#ffe178" />
              <circle cx="17.8" cy="19.5" r="1.4" fill="#ffe178" />
              <path d="M44 33 Q52 33 52 24" stroke="#1b1817" strokeWidth="4" strokeLinecap="round" fill="none" />
            </svg>
          </div>
        </div>
        <div className="h-4 w-full rounded-sm wood-plank" />

        {/* Bottom Shelf: Clickable Standing Gold-Banded Book Spines */}
        <div className="mt-7 flex min-h-[120px] items-end gap-1.5 overflow-x-auto px-2 pb-0">
          {state.books.length === 0 ? (
            <p className="pb-4 font-serif text-[20px] italic text-[#f3e3c8]/75">
              Empty shelves waiting for your next favourite read…
            </p>
          ) : (
            state.books.map((book) => {
              const active = selectedBook?.id === book.id;
              return (
                <motion.button
                  key={book.id}
                  type="button"
                  whileHover={{ y: -12 }}
                  animate={{ y: active ? -10 : 0 }}
                  onClick={() => setSelectedBookId(book.id)}
                  title={`${book.title} by ${book.author}`}
                  className="relative flex shrink-0 cursor-pointer flex-col items-center justify-between rounded-t-[3px] px-1 py-2.5 text-[#fff6e5] shadow-md transition"
                  style={{
                    background: book.spineColor,
                    height: book.height ?? 134,
                    width: (book.width ?? 26) + 4,
                    boxShadow: active ? '0 0 0 2px #ffe39f, 0 12px 24px rgba(0,0,0,0.45)' : undefined,
                  }}
                >
                  <span className="h-[2px] w-full bg-[#f0cb82]/60" />
                  <span
                    className="line-clamp-1 font-serif text-[11px] tracking-wide opacity-95"
                    style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)', maxHeight: '86px' }}
                  >
                    {book.title}
                  </span>
                  <span className="h-[2px] w-full bg-[#f0cb82]/60" />
                </motion.button>
              );
            })
          )}
        </div>
        <div className="h-4 w-full rounded-sm wood-plank" />
      </section>

      {/* Selected Book Inspector & Progress Slider */}
      <AnimatePresence mode="wait">
        {selectedBook && (
          <motion.section
            key={selectedBook.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="soft-card grid grid-cols-1 gap-6 p-6 md:grid-cols-12"
          >
            <div className="flex items-start gap-5 md:col-span-6">
              <div
                className="relative flex h-[146px] w-[104px] shrink-0 flex-col justify-between rounded-r-lg rounded-l-[3px] p-3.5 text-white shadow-lg"
                style={{ background: selectedBook.spineColor }}
              >
                <span className="font-serif text-[15px] leading-snug">{selectedBook.title}</span>
                <span className="text-[11px] opacity-85">{selectedBook.author}</span>
              </div>
              <div className="flex-1">
                <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11.5px] font-semibold text-[var(--accent)]">
                  {selectedBook.genre}
                </span>
                <h2 className="mt-2 font-serif text-[28px] leading-tight text-[var(--ink)]">
                  {selectedBook.title}
                </h2>
                <p className="text-[14px] text-[var(--ink-2)]">{selectedBook.author}</p>

                {/* Rating Stars */}
                <div className="mt-3 flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => updateBook(selectedBook.id, { rating: n })}
                      aria-label={`Rate ${n} star${n === 1 ? '' : 's'}`}
                      className="cursor-pointer p-0.5"
                    >
                      <Star
                        className={`h-4.5 w-4.5 ${
                          n <= selectedBook.rating ? 'fill-[#ebb64c] text-[#ebb64c]' : 'text-[var(--line-strong)]'
                        }`}
                      />
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => deleteBook(selectedBook.id)}
                    className="ml-auto cursor-pointer rounded-lg p-1.5 text-[var(--ink-3)] hover:text-[#c96767]"
                    aria-label="Delete book"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                {/* Page Progress Slider */}
                <div className="mt-4">
                  <div className="mb-1.5 flex items-center justify-between text-[12.5px] font-semibold text-[var(--ink)]">
                    <span className="tabular">
                      Page {selectedBook.currentPage} of {selectedBook.totalPages}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateBook(selectedBook.id, {
                          currentPage: Math.min(selectedBook.totalPages, selectedBook.currentPage + 37),
                        })
                      }
                      className="cursor-pointer rounded-lg bg-[var(--accent-soft)] px-2.5 py-1 text-[11.5px] text-[var(--accent)] hover:opacity-90"
                    >
                      Read 37 pages
                    </button>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={selectedBook.totalPages}
                    value={selectedBook.currentPage}
                    onChange={(e) => updateBook(selectedBook.id, { currentPage: Number(e.target.value) })}
                    className="liferoom-range"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-col justify-between gap-3 md:col-span-6">
              <div>
                <label className="mb-1 block text-[12.5px] font-semibold text-[var(--ink-2)]">Notes & impressions</label>
                <textarea
                  rows={3}
                  value={selectedBook.notes}
                  onChange={(e) => updateBook(selectedBook.id, { notes: e.target.value })}
                  className="w-full rounded-xl border border-[var(--line)] bg-[var(--surface-solid)] p-3 text-[13.5px] text-[var(--ink)]"
                />
              </div>
              {selectedBook.favoriteQuote && (
                <p className="rounded-xl border-l-2 border-[var(--accent)] bg-[var(--surface-2)] px-4 py-2.5 font-serif text-[18px] italic text-[var(--ink)]">
                  “{selectedBook.favoriteQuote}”
                </p>
              )}
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Shelf Filter List */}
      <div className="flex items-center gap-2">
        {[
          { id: 'reading', label: 'Currently Reading' },
          { id: 'completed', label: 'Completed' },
          { id: 'wishlist', label: 'Wish List' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setShelf(t.id as ShelfStatus)}
            className={`cursor-pointer rounded-full px-4 py-1.5 text-[13px] font-semibold transition ${
              shelf === t.id
                ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                : 'border border-[var(--line)] bg-[var(--surface)] text-[var(--ink-2)]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {shelfBooks.map((b) => (
          <motion.button
            key={b.id}
            type="button"
            whileHover={{ y: -3 }}
            onClick={() => setSelectedBookId(b.id)}
            className="soft-card flex cursor-pointer items-center gap-3 p-4 text-left"
          >
            <span className="h-14 w-3.5 shrink-0 rounded-full" style={{ background: b.spineColor }} />
            <div className="min-w-0">
              <p className="truncate font-serif text-[20px] leading-tight text-[var(--ink)]">{b.title}</p>
              <p className="truncate text-[12px] text-[var(--ink-2)]">{b.author}</p>
              <p className="tabular mt-1 text-[11.5px] font-semibold text-[var(--accent)]">
                {Math.round((b.currentPage / Math.max(1, b.totalPages)) * 100)}% read
              </p>
            </div>
          </motion.button>
        ))}
      </div>

      {/* Add Book Modal */}
      <SoftModal open={addOpen} onClose={() => setAddOpen(false)} title="Shelve a new book">
        <form onSubmit={handleAdd} className="space-y-3.5">
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Book title"
            className="w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3.5 py-2.5 text-[14px] text-[var(--ink)]"
          />
          <input
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            placeholder="Author"
            className="w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3.5 py-2.5 text-[14px] text-[var(--ink)]"
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              type="number"
              min={20}
              value={totalPages}
              onChange={(e) => setTotalPages(Number(e.target.value))}
              placeholder="Total pages"
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3.5 py-2.5 text-[14px] text-[var(--ink)]"
            />
            <input
              value={genre}
              onChange={(e) => setGenre(e.target.value)}
              placeholder="Genre"
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3.5 py-2.5 text-[14px] text-[var(--ink)]"
            />
          </div>
          <button type="submit" className="btn-lit w-full cursor-pointer py-2.5 text-[14px]">
            Add to shelf
          </button>
        </form>
      </SoftModal>
    </div>
  );
}
