import { useEffect, useState } from 'react';
import { GuideSay, type Say } from '../../../components/GuideSay';
import { PlaceShell } from '../../../components/PlaceShell';
import { StoreDialog, packsAndOnes } from '../../../components/StoreDialog';
import { PaintStore } from '../../../components/StoreRack';
import { capitalize as capital } from '../../../lib/numbers';
import { fanfare, popBubble } from '../../../lib/sound';
import { speak } from '../../../lib/speech';
import { STORE_MAX } from '../../../state/balance';
import {
  FRAMES,
  FRAME_COST,
  PALETTE,
  PICTURES,
  canFrame,
  canPaint,
  colorsOf,
  easelPicture,
  frame,
  framedPictures,
  paintBalance,
  paintCost,
  paintPart,
  pictureDone,
  type FrameId,
  type Picture
} from '../../../state/gallery';
import { useProgress } from '../../../state/progress';
import { INK, PaintDrop } from '../art';

const line = (text: string, speech = text, mood: Say['mood'] = 'smile', tone: Say['tone'] = 'plain'): Say => ({ text, speech, mood, tone });

/** One picture drawn from its parts: painted ones in their colour, the rest white with their outline. */
function PictureArt({ pic, colors, size, onPart }: { pic: Picture; colors: (string | null)[]; size: number; onPart?: (i: number) => void }) {
  return (
    <svg width={size} height={size} viewBox="0 0 200 200" className="gallery-pic" aria-hidden={onPart ? undefined : true}>
      <rect width="200" height="200" fill="#FFFFFF" />
      {pic.regions.map((r, i) => (
        <path
          key={i}
          d={r.d}
          fill={colors[i] ?? '#FFFFFF'}
          stroke={INK}
          strokeWidth={onPart ? 2.5 : 3}
          strokeLinejoin="round"
          className={onPart ? 'gallery-part' : undefined}
          onClick={onPart ? () => onPart(i) : undefined}
          role={onPart ? 'button' : undefined}
          aria-label={onPart ? `${r.name}${colors[i] ? ', kifestve' : ''}` : undefined}
        />
      ))}
    </svg>
  );
}

/** Képtár: Pötty's easel, the palette, and the wall of framed pictures. */
export function Gallery({ onBack }: { onBack: () => void }) {
  const { progress, update } = useProgress();
  const balance = paintBalance(progress);
  const pic = easelPicture(progress);
  const [color, setColor] = useState(PALETTE[0]);
  const [storeOpen, setStoreOpen] = useState(false);
  const wall = framedPictures(progress);
  const [say, setSay] = useState<Say>(() =>
    !pic
      ? line('Kész a kiállítás! Minden kép a falon lóg.', 'Kész a kiállítás! Minden kép bekeretezve lóg a falon. Nagyon szépek!', 'cheer', 'good')
      : pictureDone(progress, pic.id)
        ? line('Kész a kép! Válassz neki keretet!', 'Kész a kép! Válassz neki keretet, és felakasztjuk a falra.', 'cheer')
        : line('Válassz színt, és koppints a kép egy részére!', 'Itt a képtár. Válassz színt a palettáról, és koppints a kép egy részére. Minden új rész egy festékbe kerül, az átfestés ingyen van.', 'cheer')
  );

  useEffect(() => {
    speak(say.speech);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- Said once per visit.
  }, []);

  const tell = (s: Say) => {
    setSay(s);
    speak(s.speech);
  };

  const paint = (part: number) => {
    if (!pic) return;
    if (!canPaint(progress, pic.id, part)) {
      tell(line('Elfogyott a festék. Gyűjts még a játékokban!', 'Hoppá, elfogyott a festék. A játékokban gyűjthetsz még, aztán folytatjuk.', 'think', 'oops'));
      return;
    }
    const fresh = paintCost(progress, pic.id, part) > 0;
    const after = paintPart(progress, pic.id, part, color);
    update((p) => paintPart(p, pic.id, part, color));
    popBubble(part);
    if (pictureDone(after, pic.id) && fresh) {
      fanfare();
      tell(line('Kész a kép! Válassz neki keretet!', 'Kész a kép! Válassz neki keretet, és felakasztjuk a falra.', 'cheer', 'good'));
    } else tell(line(`Szép! ${capital(pic.regions[part].name)}.`, `Szép! ${capital(pic.regions[part].name)} kész.`, 'smile', 'good'));
  };

  const hang = (id: FrameId) => {
    if (!pic) return;
    if (!canFrame(progress, pic.id)) {
      tell(line(`A kerethez ${FRAME_COST} festék kell.`, `A kerethez ${FRAME_COST} festék kell. Gyűjts még egy kicsit a játékokban!`, 'think', 'oops'));
      return;
    }
    fanfare();
    update((p) => frame(p, pic.id, id));
    const next = PICTURES[PICTURES.indexOf(pic) + 1];
    tell(
      next
        ? line('Felkerült a falra! Itt az új kép.', `Felkerült a falra! Az állványon már ott az új kép: ${next.name.toLowerCase()}.`, 'cheer', 'good')
        : line('Kész a kiállítás!', 'Az utolsó kép is felkerült a falra. Kész a kiállítás!', 'cheer', 'good')
    );
  };

  const colors = pic ? colorsOf(progress, pic.id) : [];
  const done = pic ? pictureDone(progress, pic.id) : false;
  const full = balance >= STORE_MAX;
  const tens = packsAndOnes(balance, 'tubus', 'festék');

  return (
    <PlaceShell
      world="studio"
      className="screen--gallery"
      title="Képtár"
      onBack={onBack}
      counters={
        <button
          type="button"
          className="pill"
          aria-label={`${balance} festék. Koppints, és megmutatom a Festéktárat.`}
          onClick={() => {
            popBubble(1);
            setStoreOpen(true);
          }}
        >
          <PaintDrop />
          <span>
            {balance}
            <span className="pill__unit"> festék</span>
          </span>
        </button>
      }
    >
      <GuideSay world="studio" mood={say.mood} tone={say.tone} text={say.text} speech={say.speech} />
      <div className="gallery-room">
        <div className="gallery-easel">
          {pic ? (
            <>
              <PictureArt pic={pic} colors={colors} size={380} onPart={done ? undefined : paint} />
              <span className="gallery-easel__name">{pic.name}</span>
            </>
          ) : (
            <span className="gallery-easel__empty">Minden kép a falon!</span>
          )}
        </div>
        <div className="gallery-side">
          {pic && !done && (
            <div className="gallery-palette" role="radiogroup" aria-label="Paletta">
              {PALETTE.map((c) => (
                <button
                  key={c}
                  type="button"
                  role="radio"
                  aria-checked={c === color}
                  aria-label={COLOR_NAMES[c] ?? 'szín'}
                  className={`gallery-swatch${c === color ? ' is-on' : ''}`}
                  style={{ background: c }}
                  onClick={() => {
                    setColor(c);
                    speak(COLOR_NAMES[c] ?? '');
                  }}
                />
              ))}
            </div>
          )}
          {pic && done && (
            <div className="gallery-frames">
              {FRAMES.map((f) => (
                <button key={f.id} type="button" className="gallery-frame-pick" style={{ borderColor: f.color }} onClick={() => hang(f.id)} aria-label={`${f.name}, ${FRAME_COST} festék`}>
                  <PictureArt pic={pic} colors={colors} size={96} />
                  <span className="gallery-cost">
                    <PaintDrop size={22} />
                    {FRAME_COST}
                  </span>
                </button>
              ))}
            </div>
          )}
          <div className="gallery-wall" aria-label={`A falon ${wall.length} kép`}>
            {PICTURES.map((w) => {
              const f = FRAMES.find((x) => x.id === progress.galleryFramed[w.id]);
              return (
                <span key={w.id} className={`gallery-hung${f ? '' : ' is-empty'}`} style={f ? { borderColor: f.color } : undefined}>
                  {f && <PictureArt pic={w} colors={colorsOf(progress, w.id)} size={70} />}
                </span>
              );
            })}
          </div>
        </div>
      </div>
      {storeOpen && (
        <StoreDialog
          world="studio"
          title="Festéktár"
          back="Vissza a képtárba"
          pill={
            <div className="pill" aria-label={`${balance} festék`}>
              <PaintDrop />
              <span>{balance}</span>
            </div>
          }
          line={full ? 'Tele a Festéktár! Fessünk, és újra lesz hely.' : `${capital(tens)}.`}
          speech={
            full
              ? 'Tele a Festéktár: húsz tubus, kétszáz festék. Amíg nem festünk valamit, nem fér be több.'
              : `A Festéktárban ${tens} van. Egy tubusba tíz festék kerül. A többi a palettán vár, amíg össze nem gyűlik tíz.`
          }
          note="Tíz festék egy tubusba kerül. A Festéktárba húsz tubus, kétszáz festék fér."
          onClose={() => setStoreOpen(false)}
        >
          <PaintStore n={balance} />
        </StoreDialog>
      )}
    </PlaceShell>
  );
}

const COLOR_NAMES: Record<string, string> = {
  '#E5484D': 'piros',
  '#F08A24': 'narancs',
  '#FFC93C': 'sárga',
  '#3D8F3F': 'zöld',
  '#4FB7B3': 'türkiz',
  '#2E86DE': 'kék',
  '#7A4FB5': 'lila',
  '#F59AB0': 'rózsaszín',
  '#8A5A3B': 'barna',
  '#FFFFFF': 'fehér'
};
