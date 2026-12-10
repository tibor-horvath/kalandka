import type { ReactNode } from 'react';
import type { GameIdOf } from '../index';
import { INK, PaintDrop, RED } from './art';

/** The Festőműhely's sign on a Feladatlapok sticker's badge: a drop of paint. */
function SheetMark() {
  return <path d="M76 66 C79 71 83 74 83 78 a7 7 0 0 1 -14 0 C69 74 73 71 76 66 Z" fill="#FFFFFF" stroke="#FFFFFF" strokeWidth="1.5" strokeLinejoin="round" />;
}

// One task as it looks on the printed sheet, drawn tiny for the print shelf's card: a road, a dotted line, a cut
// line, dots and beads read at a glance where a single character would shrink to a squiggle.

const START = '#2F7D32';

const mini = (children: ReactNode) => (
  <svg viewBox="0 0 48 32" width="100%" height="100%">
    {children}
  </svg>
);

const WAVE = 'M7 22 C14 22 14 10 22 10 S30 22 38 14';

const SHEET_TASKS: Record<GameIdOf<'studio'>, ReactNode> = {
  road: mini(
    <>
      <path d={WAVE} fill="none" stroke="#8FA3B8" strokeWidth="8" strokeLinecap="round" />
      <path d={WAVE} fill="none" stroke="#E4E9EE" strokeWidth="5.5" strokeLinecap="round" />
      <circle cx="7" cy="22" r="2.6" fill={START} />
      <path d="M38 14 V5" stroke={INK} strokeWidth="1.2" strokeLinecap="round" />
      <path d="M38 5 L44 6.8 L38 8.6 Z" fill={RED} />
    </>
  ),
  lines: mini(
    <>
      <path d="M7 16 q5 -9 10 0 t10 0 t10 0" fill="none" stroke="#EEF3F7" strokeWidth="6" strokeLinecap="round" />
      <path d="M7 16 q5 -9 10 0 t10 0 t10 0" fill="none" stroke="#2E86DE" strokeWidth="2.6" strokeLinecap="round" strokeDasharray="0.1 3.8" />
      <circle cx="7" cy="16" r="2.6" fill={START} />
      <circle cx="37" cy="16" r="1.8" fill="none" stroke={INK} strokeWidth="0.9" />
    </>
  ),
  cut: mini(
    <>
      <path d="M14 16 H42" stroke={INK} strokeWidth="1.3" strokeDasharray="3 2.4" />
      <ellipse cx="7.5" cy="13" rx="3" ry="2.1" fill="none" stroke={INK} strokeWidth="1.2" />
      <ellipse cx="7.5" cy="19" rx="3" ry="2.1" fill="none" stroke={INK} strokeWidth="1.2" />
      <path d="M10 14.6 L18 16 L10 17.4 Z" fill="#D5DEE6" stroke={INK} strokeWidth="0.8" strokeLinejoin="round" />
    </>
  ),
  dots: mini(
    <>
      <path d="M12 25 L12 14 L24 6" fill="none" stroke="#7A4FB5" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      {[
        [12, 25],
        [12, 14],
        [24, 6],
        [36, 14],
        [36, 25]
      ].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="2.1" fill={i < 3 ? '#7A4FB5' : '#FFFFFF'} stroke={INK} strokeWidth="0.9" />
      ))}
    </>
  ),
  beads: mini(
    <>
      <path d="M6 10 H42 M6 23 H42" stroke="#C98B50" strokeWidth="1.2" strokeLinecap="round" />
      {['#E5484D', '#FFC93C', '#2E86DE'].map((c, i) => (
        <circle key={c} cx={14 + i * 10} cy="10" r="3.6" fill={c} stroke={INK} strokeWidth="0.9" />
      ))}
      <circle cx="14" cy="23" r="3.6" fill="#E5484D" stroke={INK} strokeWidth="0.9" />
      <circle cx="24" cy="23" r="3.6" fill="#FFFFFF" stroke={INK} strokeWidth="0.9" strokeDasharray="1.6 1.2" />
      <circle cx="34" cy="23" r="3.6" fill="#FFFFFF" stroke={INK} strokeWidth="0.9" strokeDasharray="1.6 1.2" />
    </>
  )
};

export const studioMarks = { RewardIcon: PaintDrop, SheetMark, sheetTasks: SHEET_TASKS };
