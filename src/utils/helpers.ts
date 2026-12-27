import type { MoodId, ThemeId, FontPreset, EventCategory } from '../types';

export function toDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(dateKey: string, delta: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + delta);
  return toDateKey(dt);
}

export function formatReadableDate(date: Date = new Date()): string {
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
}

export function formatShortDate(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function getGreetingWord(scene: 'sunrise' | 'day' | 'sunset' | 'night'): string {
  switch (scene) {
    case 'sunrise':
      return 'Good morning';
    case 'day':
      return 'Good afternoon';
    case 'sunset':
      return 'Good evening';
    case 'night':
      return 'Good night';
  }
}

export function formatHoursMinutes(hours: number): string {
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function sleepFeedback(hours: number): string {
  if (hours < 5.5) return 'Take it softly today.';
  if (hours < 6.75) return 'A gentle coffee morning.';
  if (hours < 7.75) return 'Steady and rested.';
  if (hours < 9) return 'Well rested.';
  return 'Deeply restored.';
}

export const MOOD_META: Record<
  MoodId,
  { label: string; color: string; prompt: string; dotColor: string }
> = {
  rough: {
    label: 'Rough',
    color: '#c97b84',
    dotColor: '#c97b84',
    prompt: 'Be kind to yourself. What feels heavy right now?',
  },
  low: {
    label: 'Low',
    color: '#9aa8c4',
    dotColor: '#8d9ec2',
    prompt: 'Quiet days belong here too. One small comfort?',
  },
  okay: {
    label: 'Okay',
    color: '#b8b1a3',
    dotColor: '#c4b89f',
    prompt: 'Ordinary days are worth remembering. One line is plenty.',
  },
  good: {
    label: 'Good',
    color: '#88b38f',
    dotColor: '#82b38c',
    prompt: 'What made today feel warm and easy?',
  },
  great: {
    label: 'Great',
    color: '#f2b84b',
    dotColor: '#f2b84b',
    prompt: 'Write down why, so you can do it again.',
  },
};

export const THEME_META: Record<
  ThemeId,
  { name: string; mood: string; swatches: [string, string, string]; isDark: boolean }
> = {
  blush: {
    name: 'Blush',
    mood: 'Golden hour',
    swatches: ['#f9ebea', '#f6d9df', '#ad4a67'],
    isDark: false,
  },
  mocha: {
    name: 'Mocha Cream',
    mood: 'Sunday coffee',
    swatches: ['#f3ebe0', '#e8d6c3', '#8b5e3c'],
    isDark: false,
  },
  sage: {
    name: 'Sage Morning',
    mood: 'Windows open',
    swatches: ['#e9eee4', '#d5e6d1', '#557d5c'],
    isDark: false,
  },
  plum: {
    name: 'Plum Night',
    mood: 'City lights, rain',
    swatches: ['#150c1e', '#4c2d6e', '#c99bff'],
    isDark: true,
  },
  midnight: {
    name: 'Midnight',
    mood: "Everyone's asleep",
    swatches: ['#0a0b0e', '#1e2433', '#8aa6ff'],
    isDark: true,
  },
};

export const FONT_META: Record<FontPreset, { name: string; desc: string }> = {
  classic: { name: 'Classic', desc: 'Instrument Serif + Figtree' },
  modern: { name: 'Modern', desc: 'Fraunces + Figtree' },
  soft: { name: 'Soft', desc: 'Instrument Serif + Nunito' },
};

export const EVENT_CATEGORY_META: Record<
  EventCategory,
  { label: string; bg: string; dot: string; text: string }
> = {
  personal: { label: 'Personal', bg: '#f6dde5', dot: '#d17893', text: '#6e3446' },
  wellness: { label: 'Wellness', bg: '#dce9d9', dot: '#6e9f6b', text: '#355436' },
  creative: { label: 'Creative', bg: '#e8e1f7', dot: '#9478c9', text: '#4a386e' },
  finance: { label: 'Money', bg: '#f9edc5', dot: '#c8a246', text: '#614c1b' },
  social: { label: 'Social', bg: '#dfeaf5', dot: '#6d99c7', text: '#2e4e6e' },
};

export function createId(prefix = 'id'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function getLevelFromXp(xp: number): { level: number; intoLevel: number; toNext: number } {
  const perLevel = 120;
  const level = Math.floor(xp / perLevel) + 1;
  const intoLevel = xp % perLevel;
  return { level, intoLevel, toNext: perLevel - intoLevel };
}
