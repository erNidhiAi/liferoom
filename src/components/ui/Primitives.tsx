import { useState, useEffect, type ReactNode } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Calendar, CheckSquare, Wallet, Sprout, ArrowRight } from 'lucide-react';
import { usePlanner } from '../../context/PlannerContext';
import { empty_moon_clouds } from '../../assets/illustrations';

/* ==========================================================================
   Animated Circular Progress Ring
   ========================================================================== */
export function ProgressRing({
  value,
  size = 54,
  stroke = 5.5,
  color = 'var(--accent)',
  children,
}: {
  value: number; // 0..100
  size?: number;
  stroke?: number;
  color?: string;
  children?: ReactNode;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--line)"
          strokeWidth={stroke}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - pct / 100) }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">{children}</div>
    </div>
  );
}

/* ==========================================================================
   Gentle Spring Modal
   ========================================================================== */
export function SoftModal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = 'max-w-lg',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  maxWidth?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#171224]/35 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 360, damping: 30 }}
            className={`relative z-10 w-full ${maxWidth} max-h-[88vh] overflow-y-auto rounded-[26px] border border-[var(--line)] bg-[var(--surface-solid)] p-6 shadow-2xl`}
          >
            <div className="mb-4 flex items-start justify-between gap-4">
              <div>
                <h2 className="font-serif text-[28px] leading-tight text-[var(--ink)]">{title}</h2>
                {subtitle && <p className="mt-1 text-[13.5px] text-[var(--ink-2)]">{subtitle}</p>}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[var(--line)] bg-[var(--surface-2)] text-[var(--ink-2)] transition hover:text-[var(--ink)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

/* ==========================================================================
   Dreamy Illustrated Empty State
   ========================================================================== */
export function EmptyState({
  title,
  message,
  action,
}: {
  title: string;
  message: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <img
        src={empty_moon_clouds}
        alt=""
        className="art-blend art-vignette animate-float-gentle mb-4 h-36 w-auto object-contain opacity-95"
      />
      <h4 className="font-serif text-[24px] text-[var(--ink)]">{title}</h4>
      <p className="mt-1 max-w-sm text-[14px] text-[var(--ink-2)]">{message}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/* ==========================================================================
   Global Quick Capture Modal ("Get it out of your head.")
   ========================================================================== */
export function QuickCaptureModal() {
  const { quickCaptureOpen, setQuickCaptureOpen, runQuickCapture, state } = usePlanner();
  const [text, setText] = useState('');

  const cur = state.preferences.currency;
  const coffeeAmt = cur === '₹' ? 180 : cur === '¥' ? 500 : 6;
  const chips = [
    'dentist friday 3pm',
    `oat latte ${cur}${coffeeAmt}`,
    'drank 2 glasses of water',
    'read 15 pages',
    'renew passport',
  ];

  const handleSubmit = (val = text) => {
    if (!val.trim()) return;
    runQuickCapture(val);
    setText('');
  };

  const trays = [
    { key: 'calendar', title: 'Calendar', bg: '#dfeaf5', text: '#2f4d6d', Icon: Calendar },
    { key: 'todo', title: 'To do', bg: '#f6dde5', text: '#6e3446', Icon: CheckSquare },
    { key: 'money', title: 'Money', bg: '#dce9d9', text: '#355436', Icon: Wallet },
    { key: 'habits', title: 'Habits', bg: '#f9edc5', text: '#614c1b', Icon: Sprout },
  ] as const;

  return (
    <SoftModal
      open={quickCaptureOpen}
      onClose={() => setQuickCaptureOpen(false)}
      title="Get it out of your head."
      subtitle="Type it the way you’d say it and each bit files itself in the right place."
      maxWidth="max-w-xl"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSubmit();
        }}
        className="flex gap-2"
      >
        <input
          autoFocus
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="What’s on your mind?"
          className="flex-1 rounded-2xl border border-[var(--line-strong)] bg-[var(--surface)] px-4 py-3 text-[15px] text-[var(--ink)] placeholder:text-[var(--ink-3)]"
        />
        <button type="submit" className="btn-lit inline-flex cursor-pointer items-center gap-1.5 px-5 text-[14px]">
          File it <ArrowRight className="h-4 w-4" />
        </button>
      </form>

      <div className="mt-3 flex flex-wrap gap-2">
        {chips.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => handleSubmit(c)}
            className="cursor-pointer rounded-full border border-[var(--line)] bg-[var(--surface-2)] px-3 py-1.5 text-[12.5px] font-medium text-[var(--ink-2)] transition hover:border-[var(--accent)] hover:text-[var(--ink)]"
          >
            + {c}
          </button>
        ))}
      </div>

      {/* 4 Pastel Filing Trays */}
      <div className="mt-5 grid grid-cols-2 gap-3">
        {trays.map(({ key, title, bg, text: ink, Icon }) => {
          const items = state.recentCaptures.filter((c) => c.tray === key).slice(0, 2);
          return (
            <div
              key={key}
              className="min-h-[84px] rounded-2xl p-3"
              style={{ background: bg, color: ink }}
            >
              <div className="flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wide opacity-80">
                <Icon className="h-3.5 w-3.5" /> {title}
              </div>
              <div className="mt-2 space-y-1.5">
                {items.length === 0 ? (
                  <p className="text-[12px] opacity-55 italic">Waiting quietly…</p>
                ) : (
                  items.map((item) => (
                    <motion.div
                      key={item.createdAt}
                      initial={{ opacity: 0, y: -8, rotate: -2 }}
                      animate={{ opacity: 1, y: 0, rotate: -0.8 }}
                      className="rounded-lg bg-white/90 px-2.5 py-1.5 text-[12px] font-semibold text-[#3a2f28] shadow-sm"
                    >
                      {item.label}
                    </motion.div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </SoftModal>
  );
}
