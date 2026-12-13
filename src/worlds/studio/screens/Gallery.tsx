import { useEffect, useId, useState } from 'react';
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
  PATTERNS,
  THEMES,
  canFrame,
  canPaint,
  colorsOf,
  easelPicture,
  fillsOf,
  frame,
  frameOf,
  framedPictures,
  framedVersion,
  keepOwnColour,
  lightness,
  paintBalance,
  paintCost,
  paintPart,
  paintMix,
  paintedCount,
  pictureDone,
  putOnEasel,
  shadeOf,
  subjectsIn,
  themeOfDay,
  todaysSubjects,
  unpaintPart,
  versionsOf,
  writeFill,
  type Fill,
  type FrameId,
  type PatternId,
  type Picture,
  type Shade,
  type ThemeId
} from '../../../state/gallery';
import { useProgress } from '../../../state/progress';
import { today } from '../../../state/screenTime';
import { INK, PaintDrop } from '../art';

const line = (text: string, speech = text, mood: Say['mood'] = 'smile', tone: Say['tone'] = 'plain'): Say => ({ text, speech, mood, tone });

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

const PATTERN_NAMES: Record<PatternId, string> = { dots: 'pöttyös', stripes: 'csíkos', checks: 'kockás', waves: 'hullámos', stars: 'csillagos' };
const SHADE_NAMES: Record<Shade, string> = { light: 'Világos', base: 'Alap', dark: 'Sötét' };

type View = 'easel' | 'pick' | 'wall';
type Tool = 'colours' | 'patterns' | 'mixer' | 'eraser' | 'frame';

/** One change on the easel, for Vissza: the part and what it held before (null: it was white, unpainted). */
interface Step {
  id: string;
  part: number;
  before: string | null;
}

const TOOL_ICONS: Record<Tool | 'undo', string> = {
  colours: 'M12 3a9 9 0 1 0 0 18c1.5 0 2-1 2-2s-1-1.5-1-2.5 1-1.5 2-1.5h2a4 4 0 0 0 4-4c0-4.4-4-8-9-8z M7.5 11h.01 M10 7h.01 M15 7h.01',
  patterns: 'M4 4h16v16H4z M4 12h16 M12 4v16',
  mixer: 'M8 3c-2 3-4 5-4 8a4 4 0 0 0 8 0c0-3-2-5-4-8z M16 9c-2 3-4 5-4 8a4 4 0 0 0 8 0c0-3-2-5-4-8z',
  eraser: 'M16 3l5 5-11 11H5l-2-2a2 2 0 0 1 0-3z M9 9l6 6 M5 19h15',
  frame: 'M3 3h18v18H3z M7 7h10v10H7z',
  undo: 'M9 14L4 9l5-5 M4 9h10a6 6 0 0 1 0 12h-3'
};

function Icon({ d, size = 32 }: { d: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

/** The pattern tiles, once per screen; every picture on it points at them by `<prefix>-<pattern>-<w|d>`. */
function PatternDefs({ prefix }: { prefix: string }) {
  const tiles = (ink: string, op: number) => ({
    dots: <circle cx="7" cy="7" r="2.6" fill={ink} fillOpacity={op} />,
    stripes: <rect width="5" height="12" fill={ink} fillOpacity={op * 0.85} />,
    checks: (
      <>
        <rect width="9" height="9" fill={ink} fillOpacity={op * 0.7} />
        <rect x="9" y="9" width="9" height="9" fill={ink} fillOpacity={op * 0.7} />
      </>
    ),
    waves: <path d="M0 7 Q5 2 10 7 T20 7" fill="none" stroke={ink} strokeOpacity={op} strokeWidth="2.4" />,
    stars: <path d="M9 3 l1.7 3.5 3.9 .4 -2.9 2.6 .9 3.8 -3.6 -2 -3.6 2 .9 -3.8 -2.9 -2.6 3.9 -.4 Z" fill={ink} fillOpacity={op} />
  });
  const size: Record<PatternId, [number, number]> = { dots: [14, 14], stripes: [12, 12], checks: [18, 18], waves: [20, 12], stars: [18, 18] };
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
      <defs>
        {(['w', 'd'] as const).flatMap((tone) => {
          const t = tone === 'w' ? tiles('#FFFFFF', 0.8) : tiles(INK, 0.35);
          return PATTERNS.map((pat) => (
            <pattern
              key={`${pat}-${tone}`}
              id={`${prefix}-${pat}-${tone}`}
              width={size[pat][0]}
              height={size[pat][1]}
              patternUnits="userSpaceOnUse"
              patternTransform={pat === 'stripes' ? 'rotate(45)' : undefined}
            >
              {t[pat]}
            </pattern>
          ));
        })}
      </defs>
    </svg>
  );
}

/** The paint for a pattern over a colour: light marks on a dark colour, dark on a light one. */
function patternPaint(prefix: string, f: Fill | null): string | null {
  if (!f?.pattern) return null;
  return `url(#${prefix}-${f.pattern}-${lightness(f.color) > 0.72 ? 'd' : 'w'})`;
}

/** One picture drawn from its parts: painted ones in their colour and pattern, the rest white with their outline. */
function PictureArt({
  pic,
  fills,
  prefix,
  size,
  className = 'gallery-pic',
  onPart
}: {
  pic: Picture;
  fills: (Fill | null)[];
  prefix: string;
  size?: number;
  className?: string;
  onPart?: (i: number) => void;
}) {
  return (
    <svg width={size} height={size} viewBox="0 0 200 200" className={className} aria-hidden={onPart ? undefined : true}>
      <rect width="200" height="200" fill="#FFFFFF" />
      {pic.regions.map((r, i) => {
        const f = fills[i];
        const pat = patternPaint(prefix, f);
        return (
          <g key={i}>
            <path
              d={r.d}
              fill={f?.color ?? '#FFFFFF'}
              stroke={INK}
              strokeWidth={onPart ? 2.2 : 3}
              strokeLinejoin="round"
              className={onPart ? 'gallery-part' : undefined}
              onClick={onPart ? () => onPart(i) : undefined}
              role={onPart ? 'button' : undefined}
              aria-label={onPart ? `${r.name}${f ? ', kifestve' : ''}` : undefined}
            />
            {pat && <path d={r.d} fill={pat} pointerEvents="none" />}
          </g>
        );
      })}
    </svg>
  );
}

/** A swatch of a frame: its paint around a white middle. */
function FrameSwatch({ id, size = 46 }: { id: string; size?: number }) {
  return (
    <span className="kt-frame-swatch" style={{ width: size, height: size, background: frameOf(id).paint }} aria-hidden="true">
      <span />
    </span>
  );
}

/** Képtár: pick a picture, paint it on Pötty's easel with colours, shades, patterns and mixed colours, and hang it in its room. */
export function Gallery({ onBack }: { onBack: () => void }) {
  const { progress, update } = useProgress();
  const prefix = 'kt' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const day = today();
  const balance = paintBalance(progress);
  const pic = easelPicture(progress);
  const [view, setView] = useState<View>(pic ? 'easel' : 'pick');
  const [theme, setTheme] = useState<ThemeId>(pic?.theme ?? themeOfDay(day));
  const [room, setRoom] = useState<ThemeId>(pic?.theme ?? framedPictures(progress)[0]?.theme ?? 'sea');
  const [levels, setLevels] = useState<Record<string, 'few' | 'many'>>({});
  const [tool, setTool] = useState<Tool>(pic && pictureDone(progress, pic.id) ? 'frame' : 'colours');
  const [base, setBase] = useState(PALETTE[0]);
  const [shade, setShade] = useState<Shade>('base');
  const [pattern, setPattern] = useState<PatternId | null>(null);
  const [mix, setMix] = useState<{ a: string; b: string; slot: 'a' | 'b' }>({ a: '#FFC93C', b: '#2E86DE', slot: 'a' });
  const [frameId, setFrameId] = useState<FrameId>('gold');
  const [steps, setSteps] = useState<Step[]>([]);
  const [storeOpen, setStoreOpen] = useState(false);
  const [say, setSay] = useState<Say>(() =>
    !pic
      ? line('Mit fessünk ma? Válassz egy képet!', 'Szia! Mit fessünk ma? Válassz egy képet. Ha kevés részt választasz, gyorsan kész lesz; ha sokat, szép részletes kép lesz belőle.', 'cheer')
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

  const brushColor = shadeOf(base, shade);
  const brush: Fill = { color: brushColor, pattern };
  const baseName = COLOR_NAMES[base] ?? 'saját szín';
  const brushName = `${shade === 'base' ? '' : SHADE_NAMES[shade].toLowerCase() + ' '}${baseName}${pattern ? `, ${PATTERN_NAMES[pattern]}` : ''}`;

  const colors = pic ? colorsOf(progress, pic.id) : [];
  const fills = pic ? fillsOf(progress, pic.id) : [];
  const done = pic ? pictureDone(progress, pic.id) : false;

  const record = (part: number, before: string | null) => pic && setSteps((s) => [...s.slice(-29), { id: pic.id, part, before }]);

  const paint = (part: number) => {
    if (!pic) return;
    const name = pic.regions[part].name;
    if (tool === 'eraser') {
      if (colors[part] === null || colors[part] === '#FFFFFF') {
        tell(line('Ez a rész még fehér.', 'Ez a rész még fehér, nincs mit radírozni.', 'think'));
        return;
      }
      record(part, colors[part]);
      update((p) => paintPart(p, pic.id, part, '#FFFFFF'));
      popBubble(part);
      tell(line(`Radír! ${capital(name)} újra fehér.`));
      return;
    }
    const fill = writeFill(brush);
    if (colors[part] === fill) {
      tell(line(`${capital(name)} már ilyen.`, `${capital(name)} már pont ilyen színű.`, 'think'));
      return;
    }
    if (!canPaint(progress, pic.id, part)) {
      tell(line('Elfogyott a festék. Gyűjts még a játékokban!', 'Hoppá, elfogyott a festék. A játékokban gyűjthetsz még, aztán folytatjuk.', 'think', 'oops'));
      return;
    }
    const fresh = paintCost(progress, pic.id, part) > 0;
    const after = paintPart(progress, pic.id, part, fill);
    record(part, colors[part]);
    update((p) => paintPart(p, pic.id, part, fill));
    popBubble(part);
    if (pictureDone(after, pic.id) && fresh) {
      fanfare();
      setTool('frame');
      tell(line('Kész a kép! Válassz neki keretet!', 'Kész a kép! Válassz neki keretet, és felakasztjuk a falra.', 'cheer', 'good'));
    } else tell(line(`Szép! ${capital(name)}.`, `Szép! ${capital(name)} ${fresh ? 'kész' : 'átfestve'}.`, 'smile', 'good'));
  };

  const undo = () => {
    const last = steps[steps.length - 1];
    if (!pic || !last || last.id !== pic.id) {
      tell(line('Nincs mit visszavonni.', 'Nincs mit visszavonni.', 'think'));
      return;
    }
    setSteps((s) => s.slice(0, -1));
    update((p) => (last.before === null ? unpaintPart(p, last.id, last.part) : paintPart(p, last.id, last.part, last.before)));
    popBubble(last.part);
    if (tool === 'frame') setTool('colours');
    tell(line('Visszavontam az utolsót.', last.before === null ? 'Visszavontam. A festék visszakerült a Festéktárba.' : 'Visszavontam az utolsót.'));
  };

  const pickTool = (t: Tool) => {
    setTool(t);
    const says: Record<Tool, Say> = {
      colours: line('Válassz színt és árnyalatot!', 'Válassz színt, aztán azt, hogy világos, alap vagy sötét legyen.'),
      patterns: line('Válassz mintát! A szín marad.', 'Válassz mintát! A színed marad, csak minta kerül rá.'),
      mixer: line('Keverj két színt!', 'Koppints két színre, és összekeverem őket. Kapsz egy egészen új színt!'),
      eraser: line('Koppints arra, amit fehérre törölnél.', 'Koppints a kép arra a részére, amit újra fehérre törölnél. A radír ingyen van.'),
      frame: line('Milyen keretet kap a kép?', 'Milyen keretet kap a kép? Válassz, és felakasztjuk a falra.')
    };
    tell(says[t]);
  };

  const hang = () => {
    if (!pic) return;
    if (!canFrame(progress, pic.id)) {
      tell(line(`A kerethez ${FRAME_COST} festék kell.`, `A kerethez ${FRAME_COST} festék kell. Gyűjts még egy kicsit a játékokban!`, 'think', 'oops'));
      return;
    }
    fanfare();
    update((p) => frame(p, pic.id, frameId));
    setSteps([]);
    setRoom(pic.theme);
    setView('wall');
    const roomName = THEMES.find((t) => t.id === pic.theme)!.room;
    tell(line('Felkerült a falra!', `Felkerült a falra, a ${roomName}be! Ha kész vagy, válassz új képet.`, 'cheer', 'good'));
  };

  const choose = (id: string, name: string) => {
    if (pic?.id !== id) setSteps([]);
    update((p) => putOnEasel(p, id));
    const started = paintedCount(progress, id) > 0;
    setTool(pictureDone(progress, id) ? 'frame' : 'colours');
    setView('easel');
    tell(line(started ? `Folytassuk: ${name}!` : `Itt a ${name.toLowerCase()}! Kezdjük!`, started ? `Folytassuk a képet: ${name.toLowerCase()}.` : `Az állványon a kép: ${name.toLowerCase()}. Válassz színt, és koppints egy részére!`, 'cheer'));
  };

  const keepMix = () => {
    const c = paintMix(mix.a, mix.b);
    setBase(c);
    setShade('base');
    setTool('colours');
    update((p) => keepOwnColour(p, c));
    popBubble(2);
    tell(line('Új színt kevertél!', 'Új színt kevertél! Bekerült a saját színeid közé.', 'cheer', 'good'));
  };

  const full = balance >= STORE_MAX;
  const tens = packsAndOnes(balance, 'tubus', 'festék');

  const nav = (to: View, label: string, icon: string) => (
    <button type="button" className="kt-nav" onClick={() => setView(to)}>
      <Icon d={icon} size={24} />
      <span className="kt-nav__label">{label}</span>
    </button>
  );

  return (
    <PlaceShell
      world="studio"
      className="screen--gallery"
      title="Képtár"
      onBack={onBack}
      counters={
        <>
          {view !== 'easel' && pic && nav('easel', 'Festőállvány', TOOL_ICONS.colours)}
          {view !== 'pick' && nav('pick', 'Képek', 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z')}
          {view !== 'wall' && nav('wall', 'Kiállítás', TOOL_ICONS.frame)}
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
        </>
      }
    >
      <PatternDefs prefix={prefix} />
      <GuideSay world="studio" mood={say.mood} tone={say.tone} text={say.text} speech={say.speech} />

      {view === 'easel' && pic && (
        <div className="kt-room">
          <nav className="kt-tools" aria-label="Eszközök">
            {(done ? (['frame', 'colours', 'patterns', 'mixer', 'eraser'] as Tool[]) : (['colours', 'patterns', 'mixer', 'eraser'] as Tool[])).map((t) => (
              <button key={t} type="button" className={`kt-tool${tool === t ? ' is-on' : ''}`} aria-pressed={tool === t} onClick={() => pickTool(t)}>
                <Icon d={TOOL_ICONS[t]} />
                {{ colours: 'Színek', patterns: 'Minták', mixer: 'Keverő', eraser: 'Radír', frame: 'Keret' }[t]}
              </button>
            ))}
            <button type="button" className="kt-tool" onClick={undo} disabled={!steps.some((s) => s.id === pic.id)}>
              <Icon d={TOOL_ICONS.undo} />
              Vissza
            </button>
          </nav>

          <div className="kt-easel">
            <PictureArt pic={pic} fills={fills} prefix={prefix} className="kt-easel__pic" onPart={paint} />
            <div className="kt-easel__label">
              <span className="kt-easel__name">{pic.name}</span>
              <span className="kt-badge">
                {colors.filter((c) => c !== null).length} / {colors.length} rész
              </span>
            </div>
          </div>

          <div className="kt-side">
            {tool === 'frame' && done ? (
              <div className="kt-card kt-framer">
                <div className="kt-framer__preview" style={{ background: frameOf(frameId).paint }}>
                  <PictureArt pic={pic} fills={fills} prefix={prefix} className="kt-framer__pic" />
                </div>
                <div className="kt-card__title">Milyen keretet kap?</div>
                <div className="kt-frames" role="radiogroup" aria-label="Keretek">
                  {FRAMES.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      role="radio"
                      aria-checked={frameId === f.id}
                      className={`kt-frame-pick${frameId === f.id ? ' is-on' : ''}`}
                      onClick={() => {
                        setFrameId(f.id);
                        speak(`${f.name} keret`);
                      }}
                    >
                      <FrameSwatch id={f.id} />
                      {f.name}
                    </button>
                  ))}
                </div>
                <button type="button" className="kt-go" onClick={hang}>
                  Felakasztom · {FRAME_COST}
                  <PaintDrop size={24} />
                </button>
              </div>
            ) : (
              <>
                <div className="kt-card kt-brush">
                  <svg width="56" height="56" viewBox="0 0 56 56" aria-hidden="true">
                    <circle cx="28" cy="28" r="25" fill={brushColor} stroke={INK} strokeWidth="2.5" />
                    {pattern && <circle cx="28" cy="28" r="25" fill={patternPaint(prefix, brush)!} />}
                  </svg>
                  <div>
                    <div className="kt-hint">{tool === 'eraser' ? 'Radírozol' : 'Ezzel festesz'}</div>
                    <div className="kt-brush__name">{tool === 'eraser' ? 'fehérre törlés' : brushName}</div>
                  </div>
                </div>

                {(tool === 'colours' || tool === 'eraser') && (
                  <div className="kt-card">
                    <div className="kt-swatches" role="radiogroup" aria-label="Paletta">
                      {PALETTE.map((c) => (
                        <button
                          key={c}
                          type="button"
                          role="radio"
                          aria-checked={c === base}
                          aria-label={COLOR_NAMES[c]}
                          className={`gallery-swatch${c === base ? ' is-on' : ''}`}
                          style={{ background: c }}
                          onClick={() => {
                            setBase(c);
                            if (tool === 'eraser') setTool('colours');
                            speak(COLOR_NAMES[c]);
                          }}
                        />
                      ))}
                    </div>
                    <div className="kt-hint">Világosabb vagy sötétebb?</div>
                    <div className="kt-shades" role="radiogroup" aria-label="Árnyalat">
                      {(['light', 'base', 'dark'] as Shade[]).map((s) => {
                        const c = shadeOf(base, s);
                        return (
                          <button
                            key={s}
                            type="button"
                            role="radio"
                            aria-checked={shade === s}
                            className={`kt-shade${shade === s ? ' is-on' : ''}`}
                            style={{ background: c, color: lightness(c) > 0.55 ? INK : '#FFFFFF' }}
                            onClick={() => {
                              setShade(s);
                              if (tool === 'eraser') setTool('colours');
                              speak(`${SHADE_NAMES[s]} ${baseName}`);
                            }}
                          >
                            {SHADE_NAMES[s]}
                          </button>
                        );
                      })}
                    </div>
                    {progress.galleryColours.length > 0 && (
                      <>
                        <div className="kt-hint">Saját színeim</div>
                        <div className="kt-own">
                          {progress.galleryColours.map((c) => (
                            <button
                              key={c}
                              type="button"
                              aria-label="saját szín"
                              className={`gallery-swatch gallery-swatch--small${c === base ? ' is-on' : ''}`}
                              style={{ background: c }}
                              onClick={() => {
                                setBase(c);
                                setShade('base');
                                if (tool === 'eraser') setTool('colours');
                                speak('A saját színed');
                              }}
                            />
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                )}

                {tool === 'patterns' && (
                  <div className="kt-card kt-patterns" role="radiogroup" aria-label="Minták">
                    {([null, ...PATTERNS] as (PatternId | null)[]).map((m) => {
                      const label = m ? capital(PATTERN_NAMES[m]) : 'Sima';
                      return (
                        <button
                          key={m ?? 'none'}
                          type="button"
                          role="radio"
                          aria-checked={pattern === m}
                          className={`kt-pattern${pattern === m ? ' is-on' : ''}`}
                          onClick={() => {
                            setPattern(m);
                            speak(label);
                          }}
                        >
                          <svg width="56" height="56" viewBox="0 0 56 56" aria-hidden="true">
                            <rect x="1" y="1" width="54" height="54" rx="12" fill={brushColor} stroke={INK} strokeWidth="2" />
                            {m && <rect x="1" y="1" width="54" height="54" rx="12" fill={patternPaint(prefix, { color: brushColor, pattern: m })!} />}
                          </svg>
                          {label}
                        </button>
                      );
                    })}
                  </div>
                )}

                {tool === 'mixer' && (
                  <div className="kt-card kt-mixer">
                    <div className="kt-mixer__sum">
                      <button
                        type="button"
                        aria-label="első szín"
                        className={`kt-drop${mix.slot === 'a' ? ' is-on' : ''}`}
                        style={{ background: mix.a }}
                        onClick={() => setMix({ ...mix, slot: 'a' })}
                      />
                      <span aria-hidden="true">+</span>
                      <button
                        type="button"
                        aria-label="második szín"
                        className={`kt-drop${mix.slot === 'b' ? ' is-on' : ''}`}
                        style={{ background: mix.b }}
                        onClick={() => setMix({ ...mix, slot: 'b' })}
                      />
                      <span aria-hidden="true">=</span>
                      <span className="kt-drop kt-drop--result" role="img" aria-label="az új szín" style={{ background: paintMix(mix.a, mix.b) }} />
                    </div>
                    <div className="kt-swatches kt-swatches--small">
                      {PALETTE.map((c) => (
                        <button
                          key={c}
                          type="button"
                          aria-label={COLOR_NAMES[c]}
                          className="gallery-swatch gallery-swatch--small"
                          style={{ background: c }}
                          onClick={() => {
                            setMix(mix.slot === 'a' ? { a: c, b: mix.b, slot: 'b' } : { a: mix.a, b: c, slot: 'a' });
                            speak(COLOR_NAMES[c]);
                          }}
                        />
                      ))}
                    </div>
                    <button type="button" className="kt-go" onClick={keepMix}>
                      Ezzel festek!
                    </button>
                  </div>
                )}

                <p className="kt-rule">Új rész: 1 festék. Átfestés, minta, radír: ingyen.</p>
              </>
            )}
          </div>
        </div>
      )}

      {view === 'pick' && (
        <div className="kt-pick">
          <div className="kt-tabs" role="tablist" aria-label="Témák">
            {THEMES.map((t) => (
              <button key={t.id} type="button" role="tab" aria-selected={theme === t.id} className={`kt-tab${theme === t.id ? ' is-on' : ''}`} onClick={() => setTheme(t.id)}>
                <span className="kt-tab__dot" style={{ background: t.color }} aria-hidden="true" />
                {t.name}
              </button>
            ))}
          </div>
          {(() => {
            const subjects = todaysSubjects(progress, theme, day);
            if (!subjects.length)
              return (
                <div className="kt-card kt-empty">
                  Ez a terem megtelt! Minden kép a falon lóg.
                  <button type="button" className="kt-go" onClick={() => {
                    setRoom(theme);
                    setView('wall');
                  }}>
                    Megnézem
                  </button>
                </div>
              );
            return (
              <div className="kt-cards">
                {subjects.map((s) => {
                  const [few, many] = versionsOf(s.id);
                  const level = levels[s.id] ?? (paintedCount(progress, many.id) > paintedCount(progress, few.id) ? 'many' : 'few');
                  const v = level === 'few' ? few : many;
                  const painted = paintedCount(progress, v.id);
                  return (
                    <div key={s.id} className="kt-card kt-pickcard">
                      <PictureArt pic={v} fills={fillsOf(progress, v.id)} prefix={prefix} className="kt-pickcard__pic" />
                      <div className="kt-pickcard__name">
                        {s.name}
                        {painted > 0 && (
                          <span className="kt-badge">
                            {painted} / {v.regions.length}
                          </span>
                        )}
                      </div>
                      <div className="kt-levels" role="radiogroup" aria-label="Hány rész legyen?">
                        {[few, many].map((x) => (
                          <button
                            key={x.id}
                            type="button"
                            role="radio"
                            aria-checked={x === v}
                            className={`kt-level${x === v ? ' is-on' : ''}`}
                            onClick={() => {
                              setLevels({ ...levels, [s.id]: x.level });
                              speak(`${x.level === 'few' ? 'Kevés' : 'Sok'} rész: ${x.regions.length}`);
                            }}
                          >
                            {x.level === 'few' ? 'Kevés rész' : 'Sok rész'}
                            <small>{x.regions.length} rész</small>
                          </button>
                        ))}
                      </div>
                      <button type="button" className="kt-go" onClick={() => choose(v.id, s.name)}>
                        {pic?.id === v.id ? 'Folytatom!' : 'Ezt festem!'}
                      </button>
                    </div>
                  );
                })}
              </div>
            );
          })()}
          {pic && (
            <div className="kt-card kt-waiting">
              <PictureArt pic={pic} fills={fills} prefix={prefix} size={72} />
              <div>
                <div className="kt-hint">Az állványon vár</div>
                <div className="kt-waiting__name">
                  {pic.name} · {colors.filter((c) => c !== null).length} / {colors.length} rész
                </div>
              </div>
              <button type="button" className="kt-soft" onClick={() => setView('easel')}>
                Folytatom
              </button>
            </div>
          )}
        </div>
      )}

      {view === 'wall' && (
        <div className="kt-gallery">
          <div className="kt-tabs" role="tablist" aria-label="Termek">
            {THEMES.map((t) => {
              const n = subjectsIn(t.id).filter((s) => framedVersion(progress, s.id)).length;
              return (
                <button key={t.id} type="button" role="tab" aria-selected={room === t.id} className={`kt-tab${room === t.id ? ' is-on' : ''}`} onClick={() => setRoom(t.id)}>
                  <span className="kt-tab__dot" style={{ background: t.color }} aria-hidden="true" />
                  {t.name}
                  <span className="kt-tab__count">{n}</span>
                </button>
              );
            })}
          </div>
          <section className="kt-wall" aria-label={THEMES.find((t) => t.id === room)!.room}>
            <div className="kt-wall__head">
              <h2>{THEMES.find((t) => t.id === room)!.room}</h2>
              <span className="kt-badge">
                {subjectsIn(room).filter((s) => framedVersion(progress, s.id)).length} / {subjectsIn(room).length} kép
              </span>
            </div>
            <div className="kt-wall__grid">
              {subjectsIn(room).map((s) => {
                const hung = framedVersion(progress, s.id);
                return (
                  <div key={s.id} className="kt-slot">
                    {hung ? (
                      <>
                        <div className="kt-hung" style={{ background: frameOf(progress.galleryFramed[hung.id]).paint }}>
                          <PictureArt pic={hung} fills={fillsOf(progress, hung.id)} prefix={prefix} className="kt-hung__pic" />
                        </div>
                        <span className="kt-plaque">{s.name}</span>
                      </>
                    ) : (
                      <>
                        <div className="kt-hung is-empty" aria-label="Üres hely" />
                        <span className="kt-plaque kt-plaque--empty">még üres</span>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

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

