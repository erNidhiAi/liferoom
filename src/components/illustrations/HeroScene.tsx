import { motion, AnimatePresence } from 'framer-motion';
import { Flame, Snowflake, Sparkles, Sunrise, Sun, Sunset, Moon } from 'lucide-react';
import { usePlanner } from '../../context/PlannerContext';
import { formatReadableDate, getGreetingWord } from '../../utils/helpers';
import type { SceneTime } from '../../types';

const SCENE_CONFIG: Record<
  SceneTime,
  {
    sky: string;
    hillBack: string;
    hillMid: string;
    hillFront: string;
    textColor: string;
    subColor: string;
    pillBg: string;
    pillText: string;
    windowGlow: string;
    isDark: boolean;
  }
> = {
  sunrise: {
    sky: 'linear-gradient(180deg, #b8d7f2 0%, #dbe6f2 32%, #f4e8e2 64%, #fde0c8 92%)',
    hillBack: '#c8d9bf',
    hillMid: '#9dbf95',
    hillFront: '#739f72',
    textColor: '#1e2747',
    subColor: 'rgba(30, 39, 71, 0.72)',
    pillBg: 'rgba(255, 255, 255, 0.68)',
    pillText: '#2c324a',
    windowGlow: '#ffe09b',
    isDark: false,
  },
  day: {
    sky: 'linear-gradient(180deg, #8ec5ee 0%, #bde0f7 48%, #e8f3fa 88%)',
    hillBack: '#b9d6b3',
    hillMid: '#8cb884',
    hillFront: '#5d935f',
    textColor: '#182b45',
    subColor: 'rgba(24, 43, 69, 0.72)',
    pillBg: 'rgba(255, 255, 255, 0.72)',
    pillText: '#1e324d',
    windowGlow: '#fff4d4',
    isDark: false,
  },
  sunset: {
    sky: 'linear-gradient(180deg, #4b4875 0%, #a56e87 38%, #ec9c8a 70%, #fbd89d 100%)',
    hillBack: '#686274',
    hillMid: '#4c575c',
    hillFront: '#334843',
    textColor: '#fff6ee',
    subColor: 'rgba(255, 246, 238, 0.82)',
    pillBg: 'rgba(25, 24, 44, 0.42)',
    pillText: '#fff5eb',
    windowGlow: '#ffd46e',
    isDark: true,
  },
  night: {
    sky: 'linear-gradient(180deg, #101633 0%, #1d2750 52%, #2c3563 100%)',
    hillBack: '#202b47',
    hillMid: '#182838',
    hillFront: '#112228',
    textColor: '#f5f1ff',
    subColor: 'rgba(232, 225, 247, 0.78)',
    pillBg: 'rgba(255, 255, 255, 0.14)',
    pillText: '#f5f1ff',
    windowGlow: '#ffcf6b',
    isDark: true,
  },
};

const SCENE_BUTTONS: Array<{ id: SceneTime; label: string; Icon: typeof Sun }> = [
  { id: 'sunrise', label: 'Sunrise', Icon: Sunrise },
  { id: 'day', label: 'Day', Icon: Sun },
  { id: 'sunset', label: 'Sunset', Icon: Sunset },
  { id: 'night', label: 'Night', Icon: Moon },
];

export function HeroScene() {
  const { state, today, updatePreferences } = usePlanner();
  const scene = state.preferences.scene;
  const cfg = SCENE_CONFIG[scene];

  const habitsDone = state.habits.filter((h) => h.completedDates.includes(today)).length;
  const totalHabits = state.habits.length;

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      className="relative overflow-hidden rounded-[26px] border border-[var(--line)] shadow-[var(--shadow-card)]"
      style={{ background: cfg.sky, minHeight: 196 }}
    >
      {/* Animated Celestial Layer */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <AnimatePresence mode="wait">
          {scene === 'night' ? (
            <motion.div
              key="stars"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.6 }}
              className="absolute inset-0"
            >
              {[
                [12, 22], [24, 14], [38, 28], [52, 12], [65, 24],
                [77, 16], [88, 26], [18, 42], [44, 40], [72, 38],
              ].map(([x, y], i) => (
                <span
                  key={i}
                  className="animate-twinkle absolute rounded-full bg-[#fff7dc]"
                  style={{
                    left: `${x}%`,
                    top: `${y}%`,
                    width: i % 3 === 0 ? 3.5 : 2.2,
                    height: i % 3 === 0 ? 3.5 : 2.2,
                    animationDelay: `${i * 0.4}s`,
                  }}
                />
              ))}
              {/* Glowing Crescent Moon */}
              <motion.svg
                initial={{ y: 16, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                className="animate-float-gentle absolute right-[13%] top-[20%] h-14 w-14 drop-shadow-[0_0_24px_rgba(255,233,168,0.65)]"
                viewBox="0 0 64 64"
              >
                <path
                  d="M42 12a20 20 0 1 0 12 36A16 16 0 0 1 42 12Z"
                  fill="#ffe8a6"
                />
              </motion.svg>
              {/* Floating Paper Lanterns */}
              {[
                { left: '62%', top: '48%', delay: '0s' },
                { left: '70%', top: '40%', delay: '1.2s' },
                { left: '84%', top: '52%', delay: '2.4s' },
              ].map((l, idx) => (
                <span
                  key={idx}
                  className="animate-lantern absolute h-4 w-3 rounded-[4px] bg-gradient-to-b from-[#ffe9aa] to-[#f4a259] shadow-[0_0_16px_rgba(255,196,107,0.85)]"
                  style={{ left: l.left, top: l.top, animationDelay: l.delay }}
                />
              ))}
            </motion.div>
          ) : (
            <motion.div
              key="sun-clouds"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.6 }}
              className="absolute inset-0"
            >
              {/* Glowing Sun Disc */}
              <motion.div
                className="absolute rounded-full"
                animate={{
                  top: scene === 'day' ? '14%' : scene === 'sunrise' ? '34%' : '46%',
                  right: scene === 'day' ? '18%' : '20%',
                }}
                transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
                style={{
                  width: scene === 'sunset' ? 86 : 64,
                  height: scene === 'sunset' ? 86 : 64,
                  background:
                    scene === 'sunset'
                      ? 'radial-gradient(circle, #fff3c7 0%, #ffbe7b 55%, rgba(255,155,105,0) 76%)'
                      : 'radial-gradient(circle, #fffbe8 0%, #ffe6a0 52%, rgba(255,230,160,0) 75%)',
                  boxShadow:
                    scene === 'sunset'
                      ? '0 0 60px 18px rgba(255, 180, 120, 0.35)'
                      : '0 0 44px 12px rgba(255, 232, 165, 0.38)',
                }}
              />
              {/* Soft Drifting Clouds */}
              <svg
                className="animate-cloud-drift absolute right-[28%] top-[16%] h-12 w-36 opacity-75"
                viewBox="0 0 180 56"
              >
                <path
                  d="M22 44h132a16 16 0 0 0 2-32 22 22 0 0 0-40-10A26 26 0 0 0 66 12a18 18 0 0 0-28 14A14 14 0 0 0 22 44Z"
                  fill={scene === 'sunset' ? '#ffd9c2' : '#ffffff'}
                />
              </svg>
              <svg
                className="animate-cloud-drift absolute right-[6%] top-[34%] h-9 w-28 opacity-65"
                style={{ animationDelay: '-7s' }}
                viewBox="0 0 180 56"
              >
                <path
                  d="M22 44h132a16 16 0 0 0 2-32 22 22 0 0 0-40-10A26 26 0 0 0 66 12a18 18 0 0 0-28 14A14 14 0 0 0 22 44Z"
                  fill={scene === 'sunset' ? '#ffbfa6' : '#ffffff'}
                />
              </svg>
              {/* Pastel Hot-Air Balloon on Day / Sunrise */}
              {(scene === 'day' || scene === 'sunrise') && (
                <svg
                  className="animate-float-gentle absolute right-[42%] top-[18%] h-14 w-10 opacity-85"
                  viewBox="0 0 40 60"
                >
                  <path
                    d="M20 4C11 4 6 12 6 20c0 9 7 15 11 22h6c4-7 11-13 11-22 0-8-5-16-14-16Z"
                    fill="#f6c1c9"
                  />
                  <path d="M20 4c-4 0-7 8-7 16 0 8 3 16 5 22h4c2-6 5-14 5-22 0-8-3-16-7-16Z" fill="#fff2d6" />
                  <line x1="17" y1="42" x2="18" y2="48" stroke="#7a5e4c" strokeWidth="1" />
                  <line x1="23" y1="42" x2="22" y2="48" stroke="#7a5e4c" strokeWidth="1" />
                  <rect x="16.5" y="48" width="7" height="5.5" rx="1.2" fill="#9a6b4f" />
                </svg>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Rolling Botanical Hills & Cozy Cottage Silhouette */}
        <svg
          className="absolute bottom-0 left-0 h-[92px] w-full"
          viewBox="0 0 1200 120"
          preserveAspectRatio="none"
        >
          <path
            d="M0 72 C 180 32, 340 94, 560 58 C 790 22, 960 88, 1200 44 L1200 120 L0 120 Z"
            fill={cfg.hillBack}
            style={{ transition: 'fill 600ms ease' }}
          />
          <path
            d="M0 88 C 220 56, 440 104, 680 72 C 910 40, 1080 90, 1200 66 L1200 120 L0 120 Z"
            fill={cfg.hillMid}
            style={{ transition: 'fill 600ms ease' }}
          />
          {/* Tiny Cozy Cottage */}
          <g transform="translate(888, 42)">
            <rect x="0" y="16" width="34" height="22" rx="2" fill={cfg.isDark ? '#2d293e' : '#fbf3e8'} />
            <polygon points="-4,17 17,2 38,17" fill={cfg.isDark ? '#4a3d52' : '#c06d58'} />
            <rect x="24" y="5" width="5" height="9" fill={cfg.isDark ? '#403448' : '#a85a46'} />
            <rect x="7" y="23" width="6" height="6" rx="1" fill={cfg.windowGlow} />
            <rect x="21" y="23" width="6" height="6" rx="1" fill={cfg.windowGlow} />
            <rect x="14" y="27" width="6" height="11" rx="1" fill={cfg.isDark ? '#544353' : '#966b51'} />
          </g>
          <path
            d="M0 98 C 280 76, 540 112, 820 92 C 990 80, 1110 100, 1200 90 L1200 120 L0 120 Z"
            fill={cfg.hillFront}
            style={{ transition: 'fill 600ms ease' }}
          />
          {/* Wildflower Dots */}
          {[
            [62, 108, '#f9e3e8'], [104, 104, '#fff1b8'], [184, 108, '#e8dff7'],
            [310, 107, '#ffe0e6'], [470, 111, '#fff3c4'], [622, 109, '#f6dde5'],
            [740, 104, '#fff2bf'], [958, 104, '#f8dce4'], [1048, 109, '#e7defa'],
            [1132, 105, '#fff3c4'],
          ].map(([cx, cy, fill], i) => (
            <circle key={i} cx={cx as number} cy={cy as number} r={3.2} fill={fill as string} opacity={cfg.isDark ? 0.65 : 0.92} />
          ))}
        </svg>
      </div>

      {/* Foreground Content */}
      <div className="relative z-10 flex flex-col justify-between gap-6 p-6 md:flex-row md:items-start md:p-8">
        <div>
          <motion.h1
            key={scene}
            initial={{ opacity: 0.4, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="font-serif text-[38px] leading-[1.04] md:text-[50px]"
            style={{ color: cfg.textColor }}
          >
            {getGreetingWord(scene)}, <span className="italic">{state.preferences.name}</span>
          </motion.h1>
          <p
            className="mt-2 text-[15px] font-medium md:text-[16px]"
            style={{ color: cfg.subColor }}
          >
            {formatReadableDate()}. {habitsDone} of {totalHabits} in bloom.
          </p>
        </div>

        {/* HUD Pills & 4-State Scene Switcher */}
        <div className="flex flex-col items-start gap-2.5 md:items-end">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-semibold backdrop-blur-md"
              style={{ background: cfg.pillBg, color: cfg.pillText }}
            >
              <Flame className="h-3.5 w-3.5 text-[#df7b4b]" />
              <span className="tabular">{state.streakDays} days</span>
            </span>
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-semibold backdrop-blur-md"
              style={{ background: cfg.pillBg, color: cfg.pillText }}
            >
              <Snowflake className="h-3.5 w-3.5 text-[#6ea6d4]" />
              <span className="tabular">{state.streakFreezes}</span>
            </span>
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-semibold backdrop-blur-md"
              style={{ background: cfg.pillBg, color: cfg.pillText }}
            >
              <Sparkles className="h-3.5 w-3.5 text-[#d9a236]" />
              <span className="tabular">{state.xpToday} XP today</span>
            </span>
          </div>

          <div
            className="inline-flex items-center gap-1 rounded-full p-1 backdrop-blur-md"
            style={{ background: cfg.pillBg }}
            role="group"
            aria-label="Scene time of day"
          >
            {SCENE_BUTTONS.map(({ id, label, Icon }) => {
              const active = scene === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => updatePreferences({ scene: id })}
                  title={label}
                  aria-label={`${label} scene`}
                  className="relative flex h-7 w-7 cursor-pointer items-center justify-center rounded-full transition-colors"
                  style={{ color: active ? '#23284a' : cfg.pillText }}
                >
                  {active && (
                    <motion.span
                      layoutId="scene-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-[#ffd87d] shadow-sm"
                    />
                  )}
                  <Icon className="relative z-10 h-3.5 w-3.5" />
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </motion.section>
  );
}
