import { useEffect, useState, type ReactNode } from 'react';
import type { Badge, Place, RewardPlace } from '../../../components/island';
import { WorldHub, type HubActions, type HubBubble } from '../../../components/WorldHub';
import { speak } from '../../../lib/speech';
import { canCreate, paintBalance } from '../../../state/gallery';
import { gamesIn, isLadderGame, solvedOf, type GameId } from '../../../state/games';
import { ladderOf } from '../../../state/ladder';
import { kidName, useActiveKid, useProfiles } from '../../../state/profiles';
import { useProgress } from '../../../state/progress';
import { newStickers } from '../../../state/stickers';
import { markOpened, welcome } from '../../../state/worlds';
import { BeadsArt, ColourArt, CutArt, DotsArt, GalleryArt, LinesArt, PaintDrop, PinchArt, RoadArt } from '../art';

const HELLO = 'Szia! Jó, hogy itt vagy a Festőműhelyben!';

/** What Pötty says when the pen sign is tapped. */
const PEN_SPEECH =
  'Itt ceruzával rajzolunk! Ha van otthon tablettoll, azzal a legjobb: úgy fogd, mint egy igazi ceruzát. De az ujjaddal is lehet. Ha tollal rajzolsz, a tenyered nyugodtan pihenhet a képernyőn.';

/** Each game's place on the island: its accessible name and picture. */
const TILES: Partial<Record<GameId, { label: string; art: ReactNode }>> = {
  road: { label: 'Kanyargós út – vezesd az autót az úton', art: <RoadArt /> },
  lines: { label: 'Vonalvarázs – fesd végig a vonalat', art: <LinesArt /> },
  cut: { label: 'Ollócska – vágj a szaggatott vonalon', art: <CutArt /> },
  dots: { label: 'Pontról pontra – kösd össze a pontokat', art: <DotsArt /> },
  beads: { label: 'Gyöngyfűzés – fűzd fel a gyöngyöket', art: <BeadsArt /> }
};

/** The games still being made: on the trail already, a tap tells they are coming. */
const SOON: { id: string; name: string; label: string; art: ReactNode; speech: string }[] = [
  { id: 'soon-pinch', name: 'Csipeszke', label: 'Csipeszke – két ujjal csipegetünk, hamarosan', art: <PinchArt />, speech: 'A Csipeszke még készül. Itt majd két ujjal csipegetünk fel apró dolgokat. Hamarosan jön!' },
  { id: 'soon-colour', name: 'Kifestő', label: 'Kifestő – színezés a vonalon belül, hamarosan', art: <ColourArt />, speech: 'A Kifestő még készül. Itt majd úgy színezünk, hogy a szín a vonalon belül maradjon. Hamarosan jön!' }
];

/** The pen tip on the island: a pen held the right way, and Pötty's word that a pen is best and a finger is fine. */
function PenSign() {
  return (
    <button type="button" className="studio-pen" onClick={() => speak(PEN_SPEECH)} aria-label={`Tipp: ${PEN_SPEECH}`}>
      <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true">
        <path d="M14 50 L44 10 L54 18 L24 58 L12 60 Z" fill="#FFC93C" stroke="#10233A" strokeWidth="3.5" strokeLinejoin="round" />
        <path d="M14 50 L24 58" stroke="#10233A" strokeWidth="3.5" />
        <path d="M12 60 L14 54 L18 57 Z" fill="#10233A" />
        <path d="M44 10 L48 5 C50 3 53 3 55 5 L58 8 C60 10 60 13 58 15 L54 18" fill="#D9485F" stroke="#10233A" strokeWidth="3.5" strokeLinejoin="round" />
      </svg>
      <span className="studio-pen__text">
        <b>Tollal a legjobb</b>
        <span>ujjal is megy</span>
      </span>
    </button>
  );
}

/** Festőműhely: Pötty's painting studio, the fourth Kalandka world. Every game is open from the start. */
export function StudioHome({ onOpen, onReward, ...actions }: HubActions & { onOpen: (game: GameId) => void; onReward: () => void }) {
  const { progress, update } = useProgress();
  const { profiles } = useProfiles();
  const kid = useActiveKid();
  const shared = profiles.kids.length > 1;
  const sticker = newStickers(progress, 'studio')[0] ?? null;
  const welcomed = progress.worlds.studio.welcomed;
  const [notice, setNotice] = useState<HubBubble | null>(null);

  const greeting = welcomed ? (shared ? `Szia, ${kidName(kid)}!` : 'Szia!') : 'Szia! Én Pötty vagyok!';
  const question = welcomed ? 'Mit rajzoljunk ma?' : 'Festő katica vagyok.';
  const intro = welcomed
    ? `${shared ? `Szia, ${kidName(kid)}! Jó, hogy itt vagy a Festőműhelyben!` : HELLO} ${question}`
    : 'Szia! Én Pötty vagyok, a festő katica. Itt ügyesítjük a kezünket: utakat, vonalakat rajzolunk, vágunk és gyöngyöt fűzünk. Tollal a legjobb, de ujjal is lehet. Kezdjük a Kanyargós úttal!';
  const sayIntro = () => speak(intro, { online: welcomed ? `${HELLO} ${question}` : intro });

  useEffect(() => {
    if (!sticker) sayIntro();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- Runs once per visit.
  }, []);

  const welcomeOnce = () => {
    if (!welcomed) update((p) => welcome(p, 'studio'));
  };
  const open = (game: GameId) => {
    welcomeOnce();
    if (!progress.worlds.studio.opened.includes(game)) update((p) => markOpened(p, 'studio', game));
    onOpen(game);
  };

  const places: Place[] = gamesIn('studio').map(({ id, name }, i) => {
    const fresh = solvedOf(progress, id) === 0;
    const unopened = fresh && !progress.worlds.studio.opened.includes(id);
    const level = isLadderGame(id) ? ladderOf(progress, id).level : 0;
    const badge: Badge = i === 0 && fresh ? { text: 'Kezdd itt!', kind: 'new' } : unopened ? { text: 'Új!', kind: 'new' } : { text: `${level + 1}. szint`, kind: 'level', level: level + 1 };
    return { id, name, label: TILES[id]!.label, badge, start: i === 0 && fresh, art: TILES[id]!.art, onOpen: () => open(id) };
  });
  for (const g of SOON)
    places.push({
      id: g.id,
      name: g.name,
      label: g.label,
      art: g.art,
      soon: () => {
        setNotice({ kicker: 'Hamarosan!', title: `A ${g.name} még készül.`, mood: 'think' });
        speak(g.speech);
      }
    });
  const reward: RewardPlace = {
    label: 'Képtár – fesd ki a képeket a festékből',
    name: 'Képtár',
    art: <GalleryArt />,
    icon: <PaintDrop size={30} />,
    count: paintBalance(progress),
    unit: 'festék',
    badge: canCreate(progress) ? { text: 'Festhetsz!', kind: 'build' } : null,
    onClick: () => {
      welcomeOnce();
      onReward();
    }
  };

  return <WorldHub world="studio" places={places} reward={reward} bubble={notice ?? { kicker: greeting, title: question, mood: 'cheer' }} onReplay={sayIntro} sticker={sticker} note={<PenSign />} {...actions} />;
}
