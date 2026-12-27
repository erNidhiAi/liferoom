import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Minus, Plus } from 'lucide-react';
import type { MoodId } from '../../types';
import { formatHoursMinutes, sleepFeedback } from '../../utils/helpers';

/* ==========================================================================
   Ambient Drifting Petals (Immersive sanctuary mode)
   ========================================================================== */
export function AmbientPetals({ enabled }: { enabled: boolean }) {
  if (!enabled) return null;
  const petals = [
    { left: '8%', dur: '22s', delay: '0s', size: 9, color: '#f4c7d6' },
    { left: '24%', dur: '26s', delay: '-6s', size: 7, color: '#e2d7f6' },
    { left: '46%', dur: '24s', delay: '-12s', size: 10, color: '#f7dec8' },
    { left: '68%', dur: '28s', delay: '-4s', size: 8, color: '#f6cddc' },
    { left: '86%', dur: '23s', delay: '-15s', size: 9, color: '#d7e8d4' },
    { left: '94%', dur: '25s', delay: '-9s', size: 7, color: '#e4dcf8' },
  ];
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      {petals.map((p, i) => (
        <span
          key={i}
          className="ambient-petal absolute top-[-18px] rounded-[60%_40%_65%_35%/55%_45%_55%_45%] opacity-50"
          style={{
            left: p.left,
            width: p.size,
            height: p.size * 0.72,
            backgroundColor: p.color,
            animation: `drift-petal ${p.dur} linear ${p.delay} infinite`,
          }}
        />
      ))}
    </div>
  );
}

/* ==========================================================================
   Growing Botanical Sprout (used inside each Habit tile)
   ========================================================================== */
export function SproutGlyph({ progress, color }: { progress: number; color: string }) {
  const pct = Math.max(0, Math.min(1, progress));
  const bloomed = pct >= 1;
  return (
    <motion.svg
      width="32"
      height="36"
      viewBox="0 0 32 36"
      className="shrink-0"
      animate={{ scale: bloomed ? [1, 1.12, 1] : 1 }}
      transition={{ duration: 0.45 }}
    >
      {/* Soil mound */}
      <ellipse cx="16" cy="31" rx="8" ry="2.2" fill="currentColor" opacity="0.16" />
      {/* Stem */}
      <motion.path
        d={pct > 0.3 ? 'M16 31 Q15 21 16 12' : 'M16 31 Q15.5 27 16 23'}
        stroke="#6f9a6b"
        strokeWidth="2.1"
        strokeLinecap="round"
        fill="none"
        initial={false}
        animate={{ pathLength: Math.max(0.25, pct) }}
        transition={{ duration: 0.5 }}
      />
      {/* Left leaf */}
      <motion.path
        d="M15.5 23 C10 22 7 18 9 15 C12 14.5 15 18 15.5 23Z"
        fill="#89b583"
        animate={{ scale: pct > 0.15 ? 1 : 0.35, opacity: pct > 0.1 ? 1 : 0.3 }}
        style={{ originX: '15px', originY: '23px' }}
      />
      {/* Right leaf */}
      <motion.path
        d="M16.5 20 C22 19 25 15 23 12 C20 11.5 17 15 16.5 20Z"
        fill="#79a673"
        animate={{ scale: pct > 0.45 ? 1 : 0.2, opacity: pct > 0.4 ? 1 : 0.15 }}
        style={{ originX: '16.5px', originY: '20px' }}
      />
      {/* Blossom petals when complete */}
      <motion.g
        animate={{ scale: bloomed ? 1 : 0, opacity: bloomed ? 1 : 0 }}
        transition={{ type: 'spring', stiffness: 320, damping: 18 }}
        style={{ originX: '16px', originY: '11px' }}
      >
        {[0, 72, 144, 216, 288].map((deg) => (
          <ellipse
            key={deg}
            cx="16"
            cy="6.5"
            rx="3.3"
            ry="4.2"
            fill={color}
            transform={`rotate(${deg} 16 11)`}
          />
        ))}
        <circle cx="16" cy="11" r="2.8" fill="#ffe18a" />
      </motion.g>
    </motion.svg>
  );
}

/* ==========================================================================
   Orchard Growing Blossom Tree (interactive — tap to shake petals!)
   ========================================================================== */
export function GrowingTree({ stage }: { stage: number }) {
  // stage: 0..1 (progress through year or level)
  const [shaking, setShaking] = useState(false);
  const clamped = Math.max(0.08, Math.min(1, stage));
  const canopyScale = 0.42 + clamped * 0.58;
  const blossomCount = Math.round(clamped * 14);

  const blossoms = [
    [76, 56], [96, 42], [116, 50], [134, 62], [68, 76], [88, 70], [108, 66],
    [126, 78], [104, 34], [82, 46], [122, 42], [64, 62], [140, 74], [96, 84],
  ];

  const handleTap = () => {
    setShaking(true);
    window.setTimeout(() => setShaking(false), 680);
  };

  return (
    <motion.button
      type="button"
      onClick={handleTap}
      whileHover={{ scale: 1.03 }}
      animate={shaking ? { rotate: [0, -3.5, 3, -2, 1.5, 0] } : { rotate: 0 }}
      transition={{ duration: 0.6 }}
      title="Tap to shake the blossoms"
      className="relative mx-auto flex cursor-pointer items-end justify-center bg-transparent p-0"
    >
      <svg width="190" height="160" viewBox="0 0 200 170" className="overflow-visible">
        {/* Soft shadow */}
        <ellipse cx="100" cy="152" rx="44" ry="8" fill="#5e7f5a" opacity="0.18" />
        {/* Trunk & roots */}
        <path
          d="M92 152 Q95 122 93 96 L107 96 Q105 122 108 152 Z"
          fill="#8c6850"
        />
        <path d="M97 104 Q80 94 70 84" stroke="#8c6850" strokeWidth="5.5" strokeLinecap="round" fill="none" />
        <path d="M103 102 Q122 92 132 80" stroke="#8c6850" strokeWidth="5.5" strokeLinecap="round" fill="none" />
        {/* Canopy clusters */}
        <motion.g
          animate={{ scale: canopyScale }}
          transition={{ type: 'spring', stiffness: 140, damping: 18 }}
          style={{ originX: '100px', originY: '92px' }}
        >
          <circle cx="72" cy="74" r="28" fill="#a7cfa0" />
          <circle cx="128" cy="72" r="27" fill="#9bc694" />
          <circle cx="100" cy="54" r="34" fill="#b4d9ad" />
          <circle cx="84" cy="56" r="22" fill="#c5e4be" />
          <circle cx="116" cy="56" r="21" fill="#c0e0b9" />
          {/* Pink blossoms */}
          {blossoms.slice(0, blossomCount).map(([cx, cy], idx) => (
            <motion.circle
              key={idx}
              cx={cx}
              cy={cy}
              r={idx % 3 === 0 ? 5.2 : 4}
              fill={idx % 2 === 0 ? '#f7c9d8' : '#fde2eb'}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: idx * 0.03 }}
            />
          ))}
        </motion.g>
        {/* Falling petals when tapped */}
        <AnimatePresence>
          {shaking &&
            [0, 1, 2, 3, 4].map((i) => (
              <motion.ellipse
                key={i}
                cx={72 + i * 16}
                cy={74}
                rx={4}
                ry={2.8}
                fill="#f6bfd2"
                initial={{ opacity: 1, y: 0, x: 0, rotate: 0 }}
                animate={{
                  opacity: 0,
                  y: 78 + i * 6,
                  x: (i % 2 === 0 ? -1 : 1) * (14 + i * 4),
                  rotate: 160,
                }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.72, ease: 'easeOut' }}
              />
            ))}
        </AnimatePresence>
      </svg>
    </motion.button>
  );
}

/* ==========================================================================
   5 Charming Line-Art Mood Faces (Liferoom style)
   ========================================================================== */
export function MoodFace({ mood, selected }: { mood: MoodId; selected?: boolean }) {
  const mouth: Record<MoodId, string> = {
    rough: 'M14 27 Q20 21 26 27',
    low: 'M14 26 Q20 23.5 26 26',
    okay: 'M14 25 L26 25',
    good: 'M14 23.5 Q20 28 26 23.5',
    great: 'M13 22 Q20 30 27 22',
  };
  return (
    <svg width="38" height="38" viewBox="0 0 40 40">
      <circle
        cx="20"
        cy="20"
        r="16.5"
        fill={selected ? '#ffda73' : 'transparent'}
        stroke={selected ? '#3a2b1f' : 'currentColor'}
        strokeWidth={selected ? 1.8 : 1.4}
        opacity={selected ? 1 : 0.72}
      />
      <circle cx="14.5" cy="16" r="1.7" fill={selected ? '#3a2b1f' : 'currentColor'} />
      <circle cx="25.5" cy="16" r="1.7" fill={selected ? '#3a2b1f' : 'currentColor'} />
      <path
        d={mouth[mood]}
        stroke={selected ? '#3a2b1f' : 'currentColor'}
        strokeWidth={selected ? 1.9 : 1.5}
        strokeLinecap="round"
        fill="none"
      />
      {mood === 'great' && selected && (
        <>
          <circle cx="10.5" cy="21" r="2.1" fill="#f5a29c" opacity="0.65" />
          <circle cx="29.5" cy="21" r="2.1" fill="#f5a29c" opacity="0.65" />
        </>
      )}
    </svg>
  );
}

/* ==========================================================================
   Drink Water Glass Card (Graduated cup, wave, ice, bubbles, pour!)
   ========================================================================== */
export function WaterGlassWidget({
  current,
  goal,
  onPour,
}: {
  current: number;
  goal: number;
  onPour: (delta: number) => void;
}) {
  const [splashing, setSplashing] = useState(false);
  const pct = Math.max(0, Math.min(1, current / Math.max(1, goal)));

  const handlePour = () => {
    setSplashing(true);
    onPour(1);
    window.setTimeout(() => setSplashing(false), 520);
  };

  return (
    <div className="soft-card flex h-full flex-col justify-between p-5" style={{ background: 'linear-gradient(180deg, color-mix(in srgb, #e7f3fb 55%, var(--surface)) 0%, var(--surface) 100%)' }}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-serif text-[24px] leading-tight text-[var(--ink)]">Drink something</h3>
          <p className="mt-0.5 text-[13px] text-[var(--ink-2)]">
            Pour one here when you pour one in the kitchen.
          </p>
        </div>
        <span className="tabular shrink-0 whitespace-nowrap rounded-full border border-[var(--line)] bg-[var(--surface-solid)] px-3 py-1 text-[12px] font-semibold text-[var(--ink-2)]">
          {current} of {goal}
        </span>
      </div>

      {/* Measuring glass */}
      <div className="relative my-4 flex items-center justify-center">
        <div className="relative h-[116px] w-[88px] overflow-hidden rounded-b-[20px] rounded-t-[8px] border-2 border-[#7ea4c4]/60 bg-white/45 backdrop-blur-sm">
          {/* Graduated ml tick marks */}
          <div className="pointer-events-none absolute right-2 top-3 bottom-3 z-20 flex flex-col justify-between">
            {[0, 1, 2, 3, 4].map((t) => (
              <span key={t} className="block h-[1.5px] w-2.5 rounded bg-[#5e7f9d]/45" />
            ))}
          </div>
          {/* Water level */}
          <motion.div
            className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#6eb2e0] via-[#8cc7ee] to-[#b5dff8]"
            animate={{ height: `${Math.max(4, pct * 92)}%` }}
            transition={{ type: 'spring', stiffness: 120, damping: 16 }}
          >
            {/* Moving wave crest */}
            <svg
              className="animate-water-wave absolute -top-[8px] left-0 h-[12px] w-[200%]"
              viewBox="0 0 200 16"
              preserveAspectRatio="none"
            >
              <path
                d="M0 8 Q 25 0 50 8 T 100 8 T 150 8 T 200 8 V16 H0 Z"
                fill="#b5dff8"
              />
            </svg>
            {/* Ice cubes */}
            {pct > 0.25 && (
              <>
                <span className="absolute left-3 top-2.5 h-4 w-4 rotate-12 rounded-[4px] bg-white/60 shadow-sm" />
                <span className="absolute right-5 top-4 h-3.5 w-3.5 -rotate-6 rounded-[4px] bg-white/55 shadow-sm" />
              </>
            )}
            {/* Rising bubbles */}
            {pct > 0.15 &&
              [22, 48, 66].map((x, idx) => (
                <span
                  key={idx}
                  className="animate-bubble absolute bottom-2 h-1.5 w-1.5 rounded-full bg-white/75"
                  style={{ left: `${x}%`, animationDelay: `${idx * 0.9}s` }}
                />
              ))}
          </motion.div>
          {/* Pour splash droplets */}
          <AnimatePresence>
            {splashing && (
              <motion.span
                initial={{ opacity: 0.9, y: -12 }}
                animate={{ opacity: 0, y: 24 }}
                exit={{ opacity: 0 }}
                className="absolute left-1/2 top-0 h-6 w-2 -translate-x-1/2 rounded-full bg-[#9ad2f5]"
              />
            )}
          </AnimatePresence>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onPour(-1)}
          aria-label="Remove one glass"
          className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[var(--line)] bg-[var(--surface-solid)] text-[var(--ink-2)] transition hover:bg-[var(--surface-2)]"
        >
          <Minus className="h-4 w-4" />
        </button>
        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={handlePour}
          className="flex h-10 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#1d284b] px-4 text-[13.5px] font-semibold text-white shadow-sm transition hover:bg-[#2a3866]"
        >
          <Plus className="h-4 w-4" /> Pour a glass
        </motion.button>
      </div>
    </div>
  );
}

/* ==========================================================================
   Sleep Moon Arc Card (Real draggable semicircular moon slider!)
   ========================================================================== */
export function SleepMoonArc({
  hours,
  history,
  onChange,
}: {
  hours: number;
  history: number[]; // last 4 nights
  onChange: (hours: number) => void;
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const dragging = useRef(false);

  const minH = 4;
  const maxH = 10;
  const t = Math.max(0, Math.min(1, (hours - minH) / (maxH - minH)));
  // Semicircle from left (PI) to right (0)
  const cx = 110;
  const cy = 96;
  const r = 74;
  const angle = Math.PI * (1 - t);
  const moonX = cx + r * Math.cos(angle);
  const moonY = cy - r * Math.sin(angle);

  const updateFromPointer = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * 220;
    const y = ((clientY - rect.top) / rect.height) * 116;
    const dx = x - cx;
    const dy = Math.max(0, cy - y);
    let ang = Math.atan2(dy, dx); // 0..PI
    ang = Math.max(0, Math.min(Math.PI, ang));
    const norm = 1 - ang / Math.PI;
    onChange(minH + norm * (maxH - minH));
  };

  return (
    <div
      className="relative flex h-full flex-col justify-between overflow-hidden rounded-[22px] border border-white/10 p-5 text-[#f6efff] shadow-[var(--shadow-card)]"
      style={{
        background: 'radial-gradient(circle at 80% 15%, #3c3a75 0%, #1d2148 52%, #131630 100%)',
      }}
    >
      {/* Stars */}
      <div className="pointer-events-none absolute inset-0">
        {[[18, 22], [44, 14], [74, 20], [88, 36], [14, 48]].map(([x, y], i) => (
          <span
            key={i}
            className="animate-twinkle absolute h-1 w-1 rounded-full bg-[#fff5d6]"
            style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${i * 0.7}s` }}
          />
        ))}
      </div>

      <div className="relative z-10">
        <div className="flex items-start justify-between">
          <div>
            <h3 className="font-serif text-[24px] leading-tight text-white">Sleep</h3>
            <p className="mt-0.5 text-[12.5px] text-white/65">{sleepFeedback(hours)}</p>
          </div>
          <span className="tabular font-serif text-[26px] leading-none text-[#ffe29a]">
            {formatHoursMinutes(hours)}
          </span>
        </div>
      </div>

      {/* Interactive draggable arc */}
      <div className="relative z-10 my-2 flex flex-col items-center">
        <svg
          ref={svgRef}
          viewBox="0 0 220 116"
          className="w-full max-w-[240px] touch-none select-none cursor-grab active:cursor-grabbing"
          onPointerDown={(e) => {
            dragging.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            updateFromPointer(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (!dragging.current) return;
            updateFromPointer(e.clientX, e.clientY);
          }}
          onPointerUp={() => {
            dragging.current = false;
          }}
        >
          <defs>
            <linearGradient id="sleepArcGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#8f7bd9" />
              <stop offset="55%" stopColor="#e8a29f" />
              <stop offset="100%" stopColor="#ffd77a" />
            </linearGradient>
          </defs>
          {/* Track */}
          <path
            d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
            fill="none"
            stroke="rgba(255,255,255,0.16)"
            strokeWidth="10"
            strokeLinecap="round"
          />
          {/* Progress Arc */}
          <path
            d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${moonX} ${moonY}`}
            fill="none"
            stroke="url(#sleepArcGrad)"
            strokeWidth="10"
            strokeLinecap="round"
          />
          {/* Draggable Moon Orb */}
          <circle cx={moonX} cy={moonY} r="14" fill="#ffe7a6" opacity="0.22" />
          <circle cx={moonX} cy={moonY} r="10.5" fill="#ffe7a6" stroke="#fff7df" strokeWidth="1.5" />
          <path
            d={`M ${moonX + 2.5} ${moonY - 5.5} a 5.5 5.5 0 1 0 3.5 9.8 a 4.5 4.5 0 0 1 -3.5 -9.8 Z`}
            fill="#272c54"
            opacity="0.32"
          />
          <text x={cx - r} y={cy + 16} textAnchor="middle" fontSize="10" fill="rgba(255,255,255,0.55)">4h</text>
          <text x={cx} y={cy - r + 24} textAnchor="middle" fontSize="10" fill="rgba(255,255,255,0.5)">Drag moon</text>
          <text x={cx + r} y={cy + 16} textAnchor="middle" fontSize="10" fill="rgba(255,255,255,0.55)">10h</text>
        </svg>
      </div>

      {/* 4-night capsule indicators */}
      <div className="relative z-10 flex items-center justify-between text-[11px] text-white/65">
        <span>Recent nights</span>
        <div className="flex items-center gap-1.5">
          {['T', 'F', 'S', 'S'].map((d, i) => {
            const val = history[i] ?? 7;
            const good = val >= 7.5;
            return (
              <span
                key={i}
                title={`${val}h`}
                className="flex h-6 w-6 items-center justify-center rounded-full border text-[10px] font-semibold"
                style={{
                  borderColor: good ? '#ffe29a' : 'rgba(255,255,255,0.2)',
                  background: good ? 'rgba(255, 226, 154, 0.2)' : 'rgba(255,255,255,0.06)',
                  color: good ? '#ffe29a' : 'rgba(255,255,255,0.72)',
                }}
              >
                {d}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ==========================================================================
   Breathe Lotus Card (6 overlapping translucent circles: 4s in, 6s out)
   ========================================================================== */
export function BreatheLotus({ onCompleteMinute }: { onCompleteMinute: () => void }) {
  const [running, setRunning] = useState(false);
  const [phase, setPhase] = useState<'in' | 'out'>('in');
  const [secondsLeft, setSecondsLeft] = useState(60);

  useEffect(() => {
    if (!running) return;
    let elapsed = 0;
    const id = window.setInterval(() => {
      elapsed += 1;
      const cycle = elapsed % 10;
      setPhase(cycle < 4 ? 'in' : 'out');
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          onCompleteMinute();
          return 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, onCompleteMinute]);

  return (
    <div
      className="soft-card flex h-full flex-col items-center justify-between p-5 text-center"
      style={{
        background:
          'linear-gradient(160deg, color-mix(in srgb, #e3f1ec 56%, var(--surface)) 0%, color-mix(in srgb, #ebe5f7 52%, var(--surface)) 100%)',
      }}
    >
      <div className="w-full text-left">
        <h3 className="font-serif text-[24px] leading-tight text-[var(--ink)]">Breathe</h3>
        <p className="mt-0.5 text-[12.5px] text-[var(--ink-2)]">
          Four seconds in, six out. A minute is enough.
        </p>
      </div>

      {/* 6-Petal Geometric Flower */}
      <button
        type="button"
        onClick={() => {
          if (running) {
            setRunning(false);
            setSecondsLeft(60);
          } else {
            setPhase('in');
            setRunning(true);
          }
        }}
        className="relative my-3 flex h-[132px] w-[132px] cursor-pointer items-center justify-center rounded-full bg-transparent"
      >
        <motion.div
          className="relative h-full w-full"
          animate={{
            scale: running ? (phase === 'in' ? 1.18 : 0.78) : 1,
            rotate: running ? (phase === 'in' ? 30 : 0) : 0,
          }}
          transition={{ duration: running ? (phase === 'in' ? 4 : 6) : 0.6, ease: 'easeInOut' }}
        >
          {[0, 60, 120, 180, 240, 300].map((deg, idx) => (
            <span
              key={deg}
              className="absolute left-1/2 top-1/2 h-[66px] w-[66px] rounded-full mix-blend-multiply dark:mix-blend-screen"
              style={{
                background: idx % 2 === 0 ? 'rgba(138, 198, 178, 0.42)' : 'rgba(179, 158, 224, 0.38)',
                transform: `translate(-50%, -50%) rotate(${deg}deg) translateY(-18px)`,
              }}
            />
          ))}
        </motion.div>
        <span className="absolute z-10 flex flex-col items-center text-[var(--ink)]">
          <span className="font-serif text-[20px] leading-none">
            {running ? (phase === 'in' ? 'Breathe in' : 'Breathe out') : 'Begin'}
          </span>
          {running && (
            <span className="tabular mt-1 text-[11px] font-semibold opacity-75">
              0:{String(secondsLeft).padStart(2, '0')}
            </span>
          )}
        </span>
      </button>

      <span className="text-[12px] font-medium text-[var(--ink-2)]">
        {running ? 'Tap gently to stop' : 'Counts toward meditation'}
      </span>
    </div>
  );
}

/* ==========================================================================
   Life Balance Concentric Pastel Arc Rings
   ========================================================================== */
export function LifeBalanceRings({
  bodyPct,
  mindPct,
  lifePct,
}: {
  bodyPct: number;
  mindPct: number;
  lifePct: number;
}) {
  const avg = Math.round((bodyPct + mindPct + lifePct) / 3);
  const rings = [
    { r: 54, pct: bodyPct, color: 'var(--ring-body)', label: 'Body' },
    { r: 42, pct: mindPct, color: 'var(--ring-mind)', label: 'Mind' },
    { r: 30, pct: lifePct, color: 'var(--ring-life)', label: 'Life' },
  ];
  return (
    <div className="soft-card flex h-full flex-col justify-between p-5">
      <div>
        <h3 className="font-serif text-[24px] leading-tight text-[var(--ink)]">Life balance</h3>
        <p className="mt-0.5 text-[12.5px] text-[var(--ink-2)]">Today’s soft rhythm</p>
      </div>
      <div className="relative my-2 flex items-center justify-center">
        <svg width="136" height="136" viewBox="0 0 136 136" className="-rotate-90">
          {rings.map((ring) => {
            const c = 2 * Math.PI * ring.r;
            const offset = c * (1 - Math.max(0.06, Math.min(1, ring.pct / 100)));
            return (
              <g key={ring.label}>
                <circle
                  cx="68"
                  cy="68"
                  r={ring.r}
                  fill="none"
                  stroke="var(--line)"
                  strokeWidth="8.5"
                />
                <motion.circle
                  cx="68"
                  cy="68"
                  r={ring.r}
                  fill="none"
                  stroke={ring.color}
                  strokeWidth="8.5"
                  strokeLinecap="round"
                  strokeDasharray={c}
                  initial={{ strokeDashoffset: c }}
                  animate={{ strokeDashoffset: offset }}
                  transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                />
              </g>
            );
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="tabular font-serif text-[30px] leading-none text-[var(--ink)]">{avg}%</span>
        </div>
      </div>
      <div className="flex items-center justify-around text-[12px] font-medium text-[var(--ink-2)]">
        {rings.map((ring) => (
          <span key={ring.label} className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: ring.color }} />
            {ring.label}
          </span>
        ))}
      </div>
    </div>
  );
}
