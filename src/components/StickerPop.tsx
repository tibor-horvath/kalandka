import { useEffect, useState, type CSSProperties } from 'react';
import { chime, fanfare, popBubble } from '../lib/sound';
import { speak } from '../lib/speech';
import { STICKERS, gameOf, type Sticker } from '../state/stickers';
import { StickerDisc, StickerSlot } from './stickers';
import { useModal } from './Modal';
import { GuideBubble, RoundButton, SpeakerIcon } from './ui';
import { WORLD_LOOK } from './worldLook';

type Phase = 'drop' | 'landed';

const RAYS = ['#FFC93C', '#F4A3C4', '#2E86DE', '#FFC93C', '#8CC45E'];
/** When the sticker first lands big in the middle (see sticker-drop in rewards.css). */
const DROP_MS = 750;

/** The still sunburst behind the big sticker: drawn once, it does not move. */
function Sunburst() {
  const beams = [0, 45, 90, 135, 180, 225, 270, 315];
  return (
    <svg className="sticker-pop__burst" viewBox="-180 -135 360 270" aria-hidden="true">
      {beams.map((a) => (
        <path key={a} d="M0 0 L-26 -180 L26 -180 Z" transform={`rotate(${a})`} />
      ))}
      <circle r="124" className="sticker-pop__burst-hole" />
    </svg>
  );
}

/**
 * A new sticker: it spins in, sparkles and shines, then stays big in the middle with its name, while its place on
 * the game's album page fills. The album card shows how many of the page are found and which one comes next.
 * Tap the big sticker to watch it again. With reduced motion the animation is skipped and the sticker simply shows.
 */
export function StickerPop({ sticker, seen, onDone }: { sticker: Sticker; seen: string[]; onDone: () => void }) {
  const game = gameOf(sticker);
  const row = STICKERS.filter((s) => s.game === sticker.game);
  const have = (s: Sticker) => s.id === sticker.id || seen.includes(s.id);
  const found = row.filter(have).length;
  const complete = found === row.length;
  const nextId = row.find((s) => !have(s))?.id;
  const [run, setRun] = useState(0);
  const [phase, setPhase] = useState<Phase>('drop');
  const modal = useModal<HTMLDivElement>();

  useEffect(() => {
    if (phase !== 'drop') return;
    const id = window.setTimeout(() => popBubble(4), DROP_MS * 0.3);
    const id2 = window.setTimeout(fanfare, DROP_MS);
    return () => {
      window.clearTimeout(id);
      window.clearTimeout(id2);
    };
  }, [phase, run]);

  useEffect(() => {
    if (phase !== 'landed' || run > 0) return;
    chime();
    speak(sticker.praise);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- Said once, when the sticker first lands; the sticker does not change while it pops.
  }, [phase]);

  const replay = () => {
    setPhase('drop');
    setRun((r) => r + 1);
  };

  return (
    <div ref={modal} className={`sticker-pop is-${phase}${complete ? ' is-complete' : ''}`} role="dialog" aria-modal="true" aria-labelledby="sticker-pop-title">
      <h2 id="sticker-pop-title" className="sticker-pop__title">
        Új matrica!
      </h2>

      <div className="sticker-pop__stage" key={`s${run}`}>
        <Sunburst />
        {phase === 'drop' && (
          <>
            <span className="sticker-pop__glow" aria-hidden="true" />
            {Array.from({ length: 10 }, (_, i) => (
              <span key={i} className="sticker-pop__ray" style={{ '--a': `${i * 36 + 8}deg` } as CSSProperties} aria-hidden="true">
                <svg viewBox="-17 -17 34 34" width="34" height="34" style={{ animationDelay: `${0.55 + (i % 3) * 0.06}s` }}>
                  <path d="M0 -16l4 12 12 4-12 4-4 12-4-12-12-4 12-4z" fill={RAYS[i % RAYS.length]} />
                </svg>
              </span>
            ))}
          </>
        )}
        <button
          type="button"
          className="sticker-pop__hero"
          onClick={replay}
          disabled={phase === 'drop'}
          aria-label={`${sticker.label}: koppints, és újra beugrik`}
          onAnimationEnd={(e) => {
            if (e.animationName === 'sticker-drop') setPhase('landed');
          }}
        >
          <StickerDisc sticker={sticker} tilt={-6} />
          <span className="sticker-pop__shine" aria-hidden="true" />
        </button>
        <span className="sticker-pop__new" aria-hidden="true">
          ÚJ
        </span>
      </div>

      <p className="sticker-pop__name">{sticker.label}</p>

      <section className="sticker-pop__card" aria-label={`${game.name}: ${found} / ${row.length}`}>
        <div className="sticker-pop__head">
          <h3 className="sticker-pop__game">{game.name}</h3>
          {complete ? (
            <span className="sticker-pop__done-badge">
              <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
                <path d="M12 2l3 6.5 7 .8-5.2 4.8 1.4 7L12 17.6 5.8 21l1.4-7L2 9.3l7-.8z" fill="#FFC93C" stroke="#E0A21E" strokeWidth="1.5" strokeLinejoin="round" />
              </svg>
              Kész az oldal · {found} / {row.length}
            </span>
          ) : (
            <span className="sticker-pop__count">
              <span className="sticker-pop__pips" aria-hidden="true">
                {row.map((s) => (
                  <span key={s.id} className={`sticker-pop__pip${have(s) ? ' is-on' : ''}`} />
                ))}
              </span>
              {found} / {row.length}
            </span>
          )}
        </div>
        <div className={`sticker-pop__row${row.length > 4 ? ' sticker-pop__row--long' : ''}${row.length > 7 ? ' sticker-pop__row--longer' : ''}`}>
          {row.map((s, i) => {
            const isNew = s.id === sticker.id;
            const tilt = [5, -6, 4][i % 3];
            return (
              <div key={s.id} className={`sticker-pop__place${isNew ? ' is-new' : ''}${s.id === nextId ? ' is-next' : ''}`}>
                {isNew ? (
                  phase === 'landed' ? (
                    <span className="sticker-pop__stuck">
                      <StickerDisc sticker={s} tilt={-6} />
                      <span className="sticker-pop__ring" aria-hidden="true" />
                    </span>
                  ) : (
                    <StickerSlot sticker={s} />
                  )
                ) : seen.includes(s.id) ? (
                  <StickerDisc sticker={s} tilt={tilt} />
                ) : (
                  <StickerSlot sticker={s} />
                )}
                <span className={`sticker-pop__label${have(s) ? '' : ' is-open'}`}>{s.label}</span>
              </div>
            );
          })}
        </div>
      </section>

      <div className="sticker-pop__foot">
        <div className="sticker-pop__say">
          <GuideBubble guide={WORLD_LOOK[game.world].guide} mood="cheer" tone="good" csepiWidth={64}>
            {sticker.praise}
          </GuideBubble>
          <RoundButton label="Meghallgatom újra" tint="blue" onClick={() => speak(sticker.praise)}>
            <SpeakerIcon />
          </RoundButton>
        </div>
        <button type="button" className="big-btn sticker-pop__done" onClick={onDone}>
          Szuper!
          <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </button>
      </div>
    </div>
  );
}
