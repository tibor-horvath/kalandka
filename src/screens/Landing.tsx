import { Suspense, lazy, useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react';
import { Bee, PatternFlower, RoundFlower, Seed, SmallPot, Sprout } from '../worlds/garden/art';
import { Csepi } from '../components/Csepi';
import { Bolt, CodeArt, Csavar, FixArt, MirrorArt, PathArt, ScaleArt, SeqArt, SortArt } from '../worlds/robot/art';
import { BeadsArt, CutArt, DotsArt, LinesArt, Potty, RoadArt } from '../worlds/studio/art';
import { Bell, DayArt, DigiArt, Kakukk, ReadArt, SandArt, SeasonArt, SetArt, SleepArt } from '../worlds/tower/art';
import { DotFace } from '../worlds/garden/seeds';
import { Avatar } from '../components/avatars';
import { KidFields, type KidDraft } from '../components/KidFields';
import { useModal } from '../components/Modal';
import { KalandkaIcon, KalandkaWordmark } from '../components/ui';
import { promptInstall, useInstallState } from '../lib/install';
import { AGE_BANDS, AVATAR_IDS, type AgeBand } from '../state/profiles';
import { LegalPage, SOURCE } from './parents/LegalPage';
import { LicensesPage } from './parents/LicensesPage';

const PrintArea = lazy(async () => ({ default: (await import('./PrintArea')).PrintArea }));

// The first page on a device that has never played here: it tells the grown-up what Kalandka is,
// and its start button asks for the first child's name and figure, saves that profile and opens the map. It scrolls like a web page, outside the game stage.
// The printable sheets open from here too, by age, before any child is named.
// Motion (landing.css) runs once: the hero on load, each section as it scrolls in; nothing loops.

// Each game with a small copy of its art from the home screens, so the grown-up recognises it there.
const GARDEN_GAMES: [string, string, ReactNode][] = [
  [
    'Számmagok',
    'Ismerkedés a számokkal 1-től 20-ig.',
    <>
      <span className="landing__game-num">3</span>
      <DotFace n={3} size={34} />
    </>
  ],
  ['Locsolás', 'Pontos számlálás egy tízes keretben.', <Sprout />],
  [
    'Mézút',
    'A számjegyek helyes írásának gyakorlása.',
    <>
      <svg aria-hidden="true" width="40" height="30" viewBox="0 0 96 70">
        <path d="M8 58 C26 6 52 70 88 14" fill="none" stroke="#E0A800" strokeWidth="8" strokeLinecap="round" strokeDasharray="0 16" />
      </svg>
      <Bee width={34} />
    </>
  ],
  [
    'Virágsor',
    'Logikai minták felismerése és folytatása.',
    <>
      <PatternFlower kind="tulip" width={24} />
      <PatternFlower kind="sun" width={24} />
      <PatternFlower kind="star" width={24} />
    </>
  ],
  [
    'Villámszem',
    'Mennyiségek felismerése egyetlen pillantás alatt.',
    <>
      <Seed size={22} />
      <Seed size={22} />
      <Seed size={22} />
    </>
  ],
  [
    'Méhkas',
    'Összeadás és kivonás 100-ig.',
    <>
      <Bee width={40} />
      <span className="landing__game-sum">2+1</span>
    </>
  ],
  [
    'Cserépbarátok',
    'Az 5 és a 10 „barátainak” (bontásának) megértése.',
    <>
      {['#E8577D', null].map((petal, i) => (
        <span key={i} className="landing__game-pot">
          {petal ? <RoundFlower petal={petal} width={22} /> : <span className="landing__game-pot-space" />}
          <SmallPot width={28} />
        </span>
      ))}
    </>
  ]
];

const ROBOT_GAMES: [string, string, ReactNode][] = [
  ['Robotút', 'Tervezés és az első saját programok megírása.', <PathArt />],
  ['Válogatógép', 'Csoportosítás és szabálykeresés.', <SortArt />],
  ['Mérleg', 'Több, kevesebb és az egyensúly fogalma.', <ScaleArt />],
  ['Mintagép', 'Összetettebb minták és szabályok felismerése.', <SeqArt />],
  ['Tükörgép', 'Tükrözés és szimmetria a gyakorlatban.', <MirrorArt />],
  ['Kódzár', 'Jelek, kódok és a kódtábla olvasása.', <CodeArt />],
  ['Hibavadász', 'A hibás kártya megtalálása és kijavítása a programban.', <FixArt />]
];

const TOWER_GAMES: [string, string, ReactNode][] = [
  ['Napirend', 'A nap sorrendje: reggel, délben, délután, este.', <DayArt />],
  ['Évszakok', 'Évszakok, a hét napjai, tegnap és holnap, hónapok.', <SeasonArt />],
  ['Óraállító', 'A mutatók beállítása az egész órától az öt percig.', <SetArt />],
  ['Hány óra?', 'Az óra leolvasása: fél, negyed, háromnegyed.', <ReadArt />],
  ['Digitóra', 'A mutatós és a digitális óra párosítása.', <DigiArt />],
  ['Kakukk alszik', 'Mennyi idő telt el két időpont között?', <SleepArt />],
  ['Homokóra', 'Mi tart tovább: egy pillanat, néhány perc vagy órák?', <SandArt />]
];

const STUDIO_GAMES: [string, string, ReactNode][] = [
  ['Kanyargós út', 'Vonalvezetés a sávon belül, egyre szűkülő úton.', <RoadArt />],
  ['Vonalvarázs', 'Írás előtti alapvonalak: hullám, cikcakk, hurok, csiga.', <LinesArt />],
  ['Ollócska', 'Vágás a vonalon: egyenes, hullámos, majd körbe.', <CutArt />],
  ['Pontról pontra', 'Számok sorban 20-ig, egyenes vonallal összekötve.', <DotsArt />],
  ['Gyöngyfűzés', 'Minta másolása és pontos mozdulat a tűhegyig.', <BeadsArt />]
];

const HIGHLIGHTS = ['Internet nélkül is működik', 'Nincs szükség fiókra', 'Minden adat a készüléken marad'];

// The page's own sections, for the header's links and the phone menu; each id is a heading or section below.
const NAV: { id: string; label: string; sub: string; tone: string; icon: ReactNode }[] = [
  {
    id: 'l-worlds',
    label: 'Játékok',
    sub: 'Négy sziget, huszonhat játék',
    tone: 'drop',
    icon: (
      <>
        <circle cx="8" cy="9" r="4" />
        <circle cx="16.5" cy="15" r="4" />
        <path d="M3 20h18" />
      </>
    )
  },
  { id: 'l-how', label: 'Így működik', sub: 'Kudarc nélkül, a gyerkőc tempójában', tone: 'good', icon: <path d="M4 18h4v-4h4v-4h4V6h4" /> },
  { id: 'l-parents', label: 'Szülőknek', sub: 'Áttekintés, képernyőidő, szintek', tone: 'oops', icon: <path d="M4 20h16M7 16v-4M12 16V7M17 16v-6" /> },
  {
    id: 'l-sheets',
    label: 'Feladatlapok',
    sub: 'Nyomtatható A4-es lapok, profil nélkül',
    tone: 'sun',
    icon: <path d="M7 9V3h10v6M7 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2M7 14h10v7H7z" />
  }
];

const PRINCIPLES: { title: string; text: string; tone: string; icon: ReactNode }[] = [
  {
    title: 'Nincs kudarc, csak egy „Hoppá”',
    text: 'Nincs piros x, és nem ketyeg az óra. Egy tévesztésnél a segítő figura együtt számol a gyerkőccel, és megmutatja, mire érdemes figyelni.',
    tone: 'oops',
    icon: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M8.5 14.5q3.5 3 7 0M9 9.5h.01M15 9.5h.01" />
      </>
    )
  },
  {
    title: 'A szint a gyerkőchöz igazodik',
    text: 'Néhány önálló, helyes válasz után a játék csendben szintet lép, elakadásnál pedig észrevétlenül könnyít a feladaton. Kezdőszintet a szülő is beállíthat.',
    tone: 'good',
    icon: <path d="M4 18h4v-4h4v-4h4V6h4" />
  },
  {
    title: 'Jutalom, ami sosem fogy el',
    text: 'Magok, csavarok, harangok, matricák – itt minden csak gyűlik. Semmi sem hervad el, semmi sem múlik a szerencsén vagy az eltöltött játékidőn.',
    tone: 'sun',
    icon: <path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6-5.3-3-5.3 3 1.2-6-4.5-4.1 6-.7Z" />
  },
  {
    title: 'Nem baj, ha még nem tud olvasni',
    text: 'Csepi, Csavar, Kakukk és Pötty magyarul mondja el a feladatokat. A gyerkőcök a saját figurájukat keresik a képernyőn, nem a nevüket kell kiolvasniuk.',
    tone: 'drop',
    icon: <path d="M5 10v4M9 7v10M13 9v6M17 6v12M21 10v4" />
  }
];

const PARENTS: { title: string; text: string; tone: string; icon: ReactNode }[] = [
  {
    title: 'Áttekintés',
    text: 'Közérthető visszajelzés arról, mi megy jól és mi nehéz még, gyakorlati ötletekkel az otthoni fejlesztéshez.',
    tone: 'drop',
    icon: <path d="M4 20h16M7 16v-4M12 16V7M17 16v-6" />
  },
  {
    title: 'Képernyőidő',
    text: 'Beállítható napi keret. Két perccel a vége előtt az app figyelmeztet, így a feladat még nyugodtan befejezhető az esti pihenő előtt.',
    tone: 'oops',
    icon: (
      <>
        <circle cx="12" cy="13" r="8" />
        <path d="M12 9v4l2.5 2.5M9.5 2.5h5" />
      </>
    )
  },
  {
    title: 'Szintek testreszabása',
    text: 'Játékonként megadható kezdőszint, hogy a kihívás mindig a gyerkőc tempójához igazodjon.',
    tone: 'good',
    icon: <path d="M4 7h10M18 7h2M4 17h4M12 17h8M16 4v6M10 14v6" />
  },
  {
    title: 'Nyomtatható feladatlapok',
    text: 'Minden játék elérhető A4-es formátumban, a gyerkőc aktuális szintjére szabva. Fekete-fehér nyomtatón is tökéletesen olvasható.',
    tone: 'sun',
    icon: <path d="M7 9V3h10v6M7 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2M7 14h10v7H7z" />
  }
];

// "Miért Kalandka?": the name as a little story, short enough to read aloud to a child.
const STORY: { title: string; text: string; tone: string; art: ReactNode }[] = [
  {
    title: 'A nagy kalandok néha túl nagyok.',
    text: 'Egy egész hegy, egy egész erdő… az sok egyszerre egy kis felfedezőnek.',
    tone: 'drop',
    art: (
      <svg width="150" height="92" viewBox="0 0 220 130" fill="none">
        <path d="M10 130 90 20l40 50 25-25 55 85Z" fill="#9fb6cf" />
        <path d="m90 20 18 25-10-4-8 10-8-9-9 4Z" fill="#ffffff" />
        <circle cx="40" cy="116" r="8" fill="var(--leaf)" />
      </svg>
    )
  },
  { title: 'Ezért kicsiben kezdjük.', text: 'Egy kis feladat, egy kis bátorság, egy kis siker. Lépésről lépésre.', tone: 'good', art: <Sprout /> },
  {
    title: 'Minden sziget egy kis kaland.',
    text: 'Csepi a Számkertben, Csavar a Műhelyben, Kakukk az Óratoronyban, Pötty a Festőműhelyben vár. Bármelyik szigetre evezhetsz, amelyikhez épp kedved van.',
    tone: 'sky',
    art: (
      <>
        <Csepi mood="smile" width={56} />
        <Csavar mood="smile" width={56} />
        <Kakukk mood="smile" width={48} />
        <Potty mood="smile" width={44} />
      </>
    )
  },
  {
    title: 'Sok kis kalandból lesz a nagy felfedező.',
    text: 'Mag, csavar, harang vagy festék – minden jó megoldás gyűlik, és mind megmarad. Holnap jöhet a következő kaland.',
    tone: 'sun',
    art: (
      <>
        <Seed size={26} />
        <Bolt size={28} />
        <Bell size={28} />
      </>
    )
  }
];

/** Staggers the hero's entrance (see .landing__in in landing.css). */
const delay = (ms: number) => ({ '--d': `${ms}ms` }) as CSSProperties;

const motion = (): ScrollBehavior => (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');

/** The section an id sits in: headings rise in as they scroll into view, so their own box is not where they come to rest. */
const sectionOf = (id: string) => {
  const el = document.getElementById(id);
  return el?.closest('section') ?? el;
};

function scrollTo(id: string) {
  sectionOf(id)?.scrollIntoView({ behavior: motion(), block: 'start' });
}

function scrollToTop(page: RefObject<HTMLDivElement | null>) {
  page.current?.scrollTo({ top: 0, behavior: motion() });
}

/** Which of NAV's sections the page has scrolled to (null above the first). */
function useCurrentSection(page: RefObject<HTMLDivElement | null>) {
  const [current, setCurrent] = useState<string | null>(null);

  useEffect(() => {
    const el = page.current;
    if (!el) return;
    let frame = 0;
    const read = () => {
      frame = 0;
      let at: string | null = null;
      for (const { id } of NAV) {
        const target = sectionOf(id);
        if (target && target.getBoundingClientRect().top <= 140) at = id;
      }
      setCurrent(at);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    read();
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      el.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame);
    };
  }, [page]);

  return current;
}

function Check({ size = 18 }: { size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

function PrinterIcon() {
  return (
    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M7 9V3h10v6M7 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2M7 14h10v7H7z" />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
    </svg>
  );
}

function UpIcon() {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 19V5M6 11l6-6 6 6" />
    </svg>
  );
}

function NavIcon({ children, size }: { children: ReactNode; size: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      {children}
    </svg>
  );
}

function GameList({ games }: { games: [string, string, ReactNode][] }) {
  return (
    <ul className="landing__games">
      {games.map(([name, skill, art]) => (
        <li key={name}>
          <span className="landing__game-art" aria-hidden="true">
            {art}
          </span>
          <span className="landing__game-text">
            <b>{name}</b>
            <span>{skill}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

function StartButton({ onStart, className = '', style, children = 'Indulhat a kaland!' }: { onStart: () => void; className?: string; style?: CSSProperties; children?: ReactNode }) {
  return (
    <button type="button" className={`landing__start ${className}`} style={style} onClick={onStart}>
      <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24">
        <path d="M7 4 L20 12 L7 20Z" fill="currentColor" />
      </svg>
      {children}
    </button>
  );
}

/** Three sheets drawn in black and white, the way they come out of the printer. */
function SheetPreviews() {
  return (
    <div className="landing__sheets-art" aria-hidden="true">
      <div className="landing__paper landing__paper--left">
        <b>Számmagok</b>
        <small>Hány pötty van? Írd a négyzetbe!</small>
        <svg viewBox="0 0 124 150" fill="none" stroke="currentColor" strokeWidth="1.5">
          {[2, 54, 106].map((y) => [2, 66].map((x) => <rect key={`${x}-${y}`} x={x} y={y} width="56" height={y === 106 ? 42 : 44} rx="6" />))}
          <g fill="currentColor" stroke="none">
            {[[14, 16], [26, 16], [38, 16], [78, 14], [90, 14], [78, 26], [90, 26], [102, 20], [14, 68], [26, 68], [78, 68], [90, 68], [102, 68], [78, 80], [14, 120], [26, 120], [38, 120], [14, 132], [78, 122]].map(([cx, cy]) => (
              <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="4" />
            ))}
          </g>
          {[30, 82, 132].map((y) => [40, 104].map((x) => <rect key={`b${x}-${y}`} x={x} y={y} width="12" height="12" rx="2" />))}
        </svg>
      </div>
      <div className="landing__paper landing__paper--mid">
        <b>Óraállító</b>
        <small>Rajzold be a mutatókat!</small>
        <svg viewBox="0 0 134 160" fill="none" stroke="currentColor" strokeWidth="1.5">
          {[
            [32, 30, 'fél négy', true],
            [100, 30, 'hét óra', false],
            [32, 106, 'negyed kettő', false],
            [100, 106, 'dél', false]
          ].map(([cx, cy, label, drawn]) => (
            <g key={label as string}>
              <circle cx={cx as number} cy={cy as number} r="26" />
              {[0, 90, 180, 270].map((deg) => (
                <path key={deg} d={`M${cx} ${(cy as number) - 26} v4`} transform={`rotate(${deg} ${cx} ${cy})`} />
              ))}
              {drawn && <path d={`M${cx} ${cy} V${(cy as number) + 20} M${cx} ${cy} L${(cx as number) + 12} ${(cy as number) - 6}`} strokeWidth="2.6" strokeLinecap="round" />}
              <text x={cx as number} y={(cy as number) + 42} fontSize="11" textAnchor="middle" fill="currentColor" stroke="none">
                {label}
              </text>
            </g>
          ))}
        </svg>
      </div>
      <div className="landing__paper landing__paper--right">
        <b>Robotút</b>
        <small>Rajzold be a robot útját a csillagig!</small>
        <svg viewBox="0 0 124 150" fill="none" stroke="currentColor" strokeWidth="1.2">
          <rect x="2" y="2" width="120" height="120" />
          <path d="M32 2V122M62 2V122M92 2V122M2 32H122M2 62H122M2 92H122" />
          <rect x="10" y="98" width="14" height="16" rx="3" fill="currentColor" />
          <path d="M107 70 l3.5 7 7.5 1 -5.5 5 1.5 7.5 -7 -3.5 -7 3.5 1.5 -7.5 -5.5 -5 7.5 -1 Z" fill="currentColor" stroke="none" />
          <rect x="36" y="36" width="22" height="22" fill="currentColor" fillOpacity=".25" />
          <rect x="66" y="96" width="22" height="22" fill="currentColor" fillOpacity=".25" />
          {[2, 24, 46, 68, 90].map((x) => (
            <rect key={x} x={x} y="132" width="16" height="16" rx="3" />
          ))}
        </svg>
      </div>
    </div>
  );
}

/** The paper way in, right under the start button: one tap on an age opens that age's sheets. */
function HeroSheets({ onOpen, className = '', style }: { onOpen: (age: AgeBand) => void; className?: string; style?: CSSProperties }) {
  return (
    <div className={`landing__hero-sheets ${className}`} style={style} role="group" aria-labelledby="l-hero-sheets">
      <p id="l-hero-sheets">
        <PrinterIcon />
        Inkább papíron? Nyomtatható feladatlapok:
      </p>
      <div className="landing__ages">
        {AGE_BANDS.map((a) => (
          <button key={a} type="button" className="landing__age" onClick={() => onOpen(a)}>
            {a === '7+' ? '7' : a} éves
          </button>
        ))}
      </div>
    </div>
  );
}

/** Every game on paper, at the starting level for the age picked here; no child needs to be named first. */
function Sheets({ onOpen }: { onOpen: (age: AgeBand) => void }) {
  const [age, setAge] = useState<AgeBand>('6');

  return (
    <section id="l-sheets" className="landing__section landing__section--tight" aria-labelledby="l-sheets-title">
      <div className="landing__wrap landing__sheets landing__reveal">
        <div className="landing__sheets-text">
          <p className="landing__tag landing__tag--sun">
            <PrinterIcon />
            Képernyő nélkül, papíron is
          </p>
          <h2 id="l-sheets-title">Nyomtatható feladatlapok percek alatt</h2>
          <p className="landing__sheets-lead">
            Mind a huszonhat játékunk kinyomtatható A4-es feladatlapként – regisztráció és profil nélkül, akár most rögtön. Csak válaszd ki, hány éves a gyerkőc, és máris a neki megfelelő
            szintű feladatok nyílnak meg. A lapokat úgy terveztük, hogy fekete-fehér nyomtatón is tökéletesen olvashatók legyenek.
          </p>
          <div className="landing__ages" role="radiogroup" aria-labelledby="l-sheets-age">
            <span id="l-sheets-age">Hány éves a gyerkőc?</span>
            {AGE_BANDS.map((a) => (
              <button key={a} type="button" role="radio" aria-checked={age === a} className={`landing__age${age === a ? ' is-on' : ''}`} onClick={() => setAge(a)}>
                {a === '7+' ? '7' : a} éves
              </button>
            ))}
          </div>
          <div className="landing__sheets-go">
            <button type="button" className="landing__dark" onClick={() => onOpen(age)}>
              <PrinterIcon />
              Feladatlapok megnyitása
            </button>
            <p>Internet nélkül is nyomtatható.</p>
          </div>
        </div>
        <SheetPreviews />
      </div>
    </section>
  );
}

/** Why the name: kaland + -ka, then the same idea as a four-step story. */
function NameStory() {
  return (
    <section className="landing__section landing__section--soft" aria-labelledby="l-name">
      <div className="landing__wrap landing__name">
        <p className="landing__tag landing__reveal">Miért Kalandka?</p>
        <h2 id="l-name" className="landing__reveal">
          Mert minden napba belefér egy kis kaland.
        </h2>
        <div className="landing__name-sum landing__reveal" role="group" aria-label="kaland meg -ka, az Kalandka">
          <div className="landing__name-part">
            <b>kaland</b>
            <span>valami új és izgalmas, amit még nem próbáltál</span>
          </div>
          <span className="landing__name-op" aria-hidden="true">
            +
          </span>
          <div className="landing__name-part">
            <b className="landing__name-ka">-ka</b>
            <span>a becéző kis végződés: kicsivé és kedvessé teszi a szót</span>
          </div>
          <span className="landing__name-op" aria-hidden="true">
            =
          </span>
          <div className="landing__name-part landing__name-part--whole">
            <KalandkaWordmark size={40} color="#ffffff" accent="#9fd3ef" />
            <span>egy kis kaland, pont akkora, amekkora neked való</span>
          </div>
        </div>
        <ol className="landing__story">
          {STORY.map((s, i) => (
            <li key={s.title} className="landing__reveal">
              <span className={`landing__story-art landing__story-art--${s.tone}`} aria-hidden="true">
                {s.art}
              </span>
              <span className="landing__story-step">{i + 1}.</span>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Install() {
  const state = useInstallState();
  // Shown on this visit: when the browser reports the install, the card turns into a "done" moment instead of vanishing.
  const [offered] = useState(state !== 'installed');
  if (state === 'installed' && !offered) return null;

  if (state === 'installed') {
    return (
      <section id="l-install" className="landing__section landing__section--tight">
        <div className="landing__wrap landing__installed" role="status">
          <span className="landing__done-ring">
            <svg aria-hidden="true" width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
              <path className="landing__done-check" d="M5 12.5l4.5 4.5L19 7.5" />
            </svg>
          </span>
          <div>
            <h2>Kész! Kalandka a kezdőképernyőn van.</h2>
            <p>Mostantól a saját ikonjáról indul, teljes képernyőn.</p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section id="l-install" className="landing__section landing__section--tight" aria-labelledby="l-install-title">
      <div className="landing__wrap landing__install landing__reveal">
        <KalandkaIcon size={96} />
        <div className="landing__install-text">
          <h2 id="l-install-title">Tegyétek a kezdőképernyőre!</h2>
          <p>Saját ikonnal, teljes képernyőn, zavaró böngészősávok nélkül indul – és telepítés után internet sem kell hozzá.</p>
          {state === 'ready' && (
            <button type="button" className="landing__ghost" onClick={() => void promptInstall()}>
              <DownloadIcon />
              Kalandka telepítése
            </button>
          )}
        </div>
        {state === 'ios' && (
          <ol className="landing__steps">
            <li>Nyisd meg az oldalt a Safariban.</li>
            <li>Koppints a Megosztás gombra.</li>
            <li>Válaszd: Főképernyőhöz adás.</li>
          </ol>
        )}
        {state === 'manual' && (
          <ol className="landing__steps">
            <li>Nyisd meg a böngésző menüjét (⋮).</li>
            <li>Válaszd az Alkalmazás telepítése vagy a Hozzáadás a kezdőképernyőhöz lehetőséget.</li>
          </ol>
        )}
      </div>
    </section>
  );
}

/** The grown-up names the first child before anything is saved; cancelling leaves the device untouched. */
function FirstKid({ onCreate, onCancel }: { onCreate: (kid: KidDraft) => void; onCancel: () => void }) {
  const [draft, setDraft] = useState<KidDraft>({ name: '', avatar: 'frog', age: null });
  const [missingName, setMissingName] = useState(false);
  const modal = useModal<HTMLFormElement>();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);

  const create = () => {
    const name = draft.name.trim();
    if (!name) {
      setMissingName(true);
      return;
    }
    onCreate({ ...draft, name });
  };

  return (
    <div className="landing__modal" onClick={(e) => e.target === e.currentTarget && onCancel()}>
      <form
        ref={modal}
        className="landing__dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="first-kid-title"
        onSubmit={(e) => {
          e.preventDefault();
          create();
        }}
      >
        <div className="landing__dialog-head">
          <Avatar id={draft.avatar} size={64} />
          <div>
            <h2 id="first-kid-title">Ki fog játszani?</h2>
            <p>Saját kertet, magokat és szinteket kap. Testvéreket később a Szülői sarokban adhatsz hozzá.</p>
          </div>
        </div>
        <KidFields
          draft={draft}
          onChange={(patch) => {
            setDraft((d) => ({ ...d, ...patch }));
            if (patch.name !== undefined) setMissingName(false);
          }}
          free={AVATAR_IDS}
          missingName={missingName}
          ageHint="Ebből állítjuk a kezdő szinteket. Később a Szülői sarokban bármikor módosíthatod."
          autoFocus
        />
        <div className="pa-row landing__dialog-buttons">
          <button type="button" className="pa-btn pa-btn--quiet" onClick={onCancel}>
            Mégse
          </button>
          <button type="submit" className="pa-btn pa-btn--go">
            Kezdhetjük!
          </button>
        </div>
      </form>
    </div>
  );
}

type LegalView = 'legal' | 'licenses';

/**
 * The privacy notice and operator details, open to any visitor in the same calm adult space as the sheets: no gate, it is for grown-ups.
 * It also holds the open-source licenses, opened from the legal page or straight from the footer.
 */
function LegalSheet({ start, onClose }: { start: LegalView; onClose: () => void }) {
  const modal = useModal<HTMLDivElement>();
  const [view, setView] = useState<LegalView>(start);
  const main = useRef<HTMLElement>(null);
  useEffect(() => {
    main.current?.scrollTo({ top: 0 });
  }, [view]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div ref={modal} className="pa pa--print" role="dialog" aria-modal="true" aria-label={view === 'legal' ? 'Adatkezelés és impresszum' : 'Nyílt forráskódú licencek'}>
      <header className="pa-printbar">
        <div className="pa-nav__brand">
          <KalandkaIcon size={44} />
          <div>
            <div className="pa-nav__title">Jogi információk</div>
            <div className="pa-nav__sub">Kalandka · {view === 'legal' ? 'adatkezelés és impresszum' : 'nyílt forráskódú licencek'}</div>
          </div>
        </div>
        <button type="button" className="pa-nav__back" onClick={onClose} autoFocus>
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 5l-7 7 7 7" />
          </svg>
          Vissza
        </button>
      </header>
      <main className="pa-main" ref={main}>
        {view === 'legal' ? (
          <LegalPage onLicenses={() => setView('licenses')} />
        ) : (
          <LicensesPage onBack={start === 'legal' ? () => setView('legal') : undefined} />
        )}
      </main>
    </div>
  );
}

/**
 * Stays at the top while the page scrolls: on the sky at first, then a slim white bar that marks the section in view.
 * Below 1140px the section links fold into a menu that opens under the bar.
 */
function Header({ page, installed, onStart, back }: { page: RefObject<HTMLDivElement | null>; installed: boolean; onStart: () => void; back?: string }) {
  const current = useCurrentSection(page);
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      toggle.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const go = (id: string) => {
    setOpen(false);
    scrollTo(id);
  };

  return (
    <header className={`landing__top${open ? ' is-open' : ''}`}>
      <div className="landing__wrap landing__bar landing__in landing__in--bar">
        <button
          type="button"
          className="landing__brand"
          aria-label="Kalandka, az oldal teteje"
          onClick={() => {
            setOpen(false);
            scrollToTop(page);
          }}
        >
          <KalandkaIcon size={44} />
          <KalandkaWordmark size={30} />
        </button>
        <nav className="landing__nav" aria-label="Az oldal részei">
          <ul>
            {NAV.map((n) => (
              <li key={n.id}>
                <button type="button" className="landing__link" aria-current={current === n.id ? 'location' : undefined} onClick={() => go(n.id)}>
                  {n.id === 'l-sheets' && <PrinterIcon />}
                  {n.label}
                </button>
              </li>
            ))}
          </ul>
        </nav>
        <div className="landing__actions">
          {!installed && (
            <button type="button" className="landing__chip" onClick={() => go('l-install')}>
              <DownloadIcon />
              Telepítés
            </button>
          )}
          <StartButton onStart={onStart}>
            <span className="landing__start-long">{back ?? 'Indítás'}</span>
            <span className="landing__start-short">{back ? 'Játék' : 'Indítás'}</span>
          </StartButton>
          <button
            ref={toggle}
            type="button"
            className="landing__menu-btn"
            aria-expanded={open}
            aria-controls="l-menu"
            aria-label={open ? 'Menü bezárása' : 'Menü megnyitása'}
            onClick={() => setOpen((o) => !o)}
          >
            <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
              <path d={open ? 'M6 6l12 12M18 6L6 18' : 'M4 7h16M4 12h16M4 17h16'} />
            </svg>
          </button>
        </div>
      </div>
      {open && (
        <div id="l-menu" className="landing__menu">
          <nav className="landing__menu-panel" aria-label="Menü">
            <ul>
              {NAV.map((n) => (
                <li key={n.id}>
                  <button type="button" className="landing__row" aria-current={current === n.id ? 'location' : undefined} onClick={() => go(n.id)}>
                    <span className={`landing__icon landing__icon--${n.tone}`}>
                      <NavIcon size={24}>{n.icon}</NavIcon>
                    </span>
                    <span className="landing__row-text">
                      <b>{n.label}</b>
                      <span>{n.sub}</span>
                    </span>
                    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M9 5l7 7-7 7" />
                    </svg>
                  </button>
                </li>
              ))}
            </ul>
            <div className="landing__menu-actions">
              {!installed && (
                <button type="button" className="landing__menu-install" onClick={() => go('l-install')}>
                  <DownloadIcon />
                  Telepítés a kezdőképernyőre
                </button>
              )}
              <StartButton
                onStart={() => {
                  setOpen(false);
                  onStart();
                }}
              >
                {back}
              </StartButton>
            </div>
            <p className="landing__menu-note">
              <Check size={16} />
              Internet és fiók nélkül is működik
            </p>
          </nav>
        </div>
      )}
    </header>
  );
}

/** Below the last call to action: a wave into the dark footer, the page's links again, the legal links and the maker's badge. */
function Footer({ page, installed, onLegal }: { page: RefObject<HTMLDivElement | null>; installed: boolean; onLegal: (view: LegalView) => void }) {
  const top = () => scrollToTop(page);

  return (
    <>
      <svg className="landing__wave" aria-hidden="true" viewBox="0 0 1440 48" preserveAspectRatio="none">
        <path d="M0 48 C 240 4 480 4 720 26 S 1200 50 1440 10 V48 Z" />
      </svg>
      <footer className="landing__foot">
        <div className="landing__wrap landing__foot-grid">
          <div className="landing__foot-brand">
            <div className="landing__foot-mark">
              <div>
                <KalandkaWordmark size={34} color="#ffffff" accent="#9fd3ef" />
                <p>
                  Gondolkodós játékok 5–7 éveseknek<span className="landing__foot-more">, magyarul, tabletre és telefonra</span>
                </p>
              </div>
              <button type="button" className="landing__top-round" aria-label="Vissza a tetejére" onClick={top}>
                <UpIcon />
              </button>
            </div>
            <ul className="landing__foot-highlights">
              {HIGHLIGHTS.map((h) => (
                <li key={h}>
                  <Check size={16} />
                  {h}
                </li>
              ))}
            </ul>
          </div>
          <nav className="landing__foot-col" aria-labelledby="l-foot-explore">
            <h3 id="l-foot-explore">Felfedezés</h3>
            <ul>
              <li>
                <button type="button" className="landing__foot-link" onClick={() => scrollTo('l-worlds')}>
                  Számkertész
                </button>
              </li>
              <li>
                <button type="button" className="landing__foot-link" onClick={() => scrollTo('l-worlds')}>
                  Robotműhely
                </button>
              </li>
              <li>
                <button type="button" className="landing__foot-link" onClick={() => scrollTo('l-worlds')}>
                  Óratorony
                </button>
              </li>
              <li>
                <button type="button" className="landing__foot-link" onClick={() => scrollTo('l-how')}>
                  Így működik
                </button>
              </li>
            </ul>
          </nav>
          <nav className="landing__foot-col" aria-labelledby="l-foot-parents">
            <h3 id="l-foot-parents">Szülőknek</h3>
            <ul>
              <li>
                <button type="button" className="landing__foot-link" onClick={() => scrollTo('l-parents')}>
                  Szülői sarok
                </button>
              </li>
              <li>
                <button type="button" className="landing__foot-link" onClick={() => scrollTo('l-sheets')}>
                  Feladatlapok
                </button>
              </li>
              {!installed && (
                <li>
                  <button type="button" className="landing__foot-link" onClick={() => scrollTo('l-install')}>
                    Telepítés
                  </button>
                </li>
              )}
            </ul>
          </nav>
          <nav className="landing__foot-col landing__foot-col--info" aria-labelledby="l-foot-info">
            <h3 id="l-foot-info">Információk</h3>
            <ul>
              <li>
                <button type="button" className="landing__foot-link" onClick={() => onLegal('legal')}>
                  Adatkezelés és impresszum
                </button>
              </li>
              <li>
                <a className="landing__foot-link" href={SOURCE.repo} target="_blank" rel="noreferrer">
                  Forráskód (AGPL-3.0)
                  <svg role="img" aria-label="új lapon nyílik" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
                  </svg>
                </a>
              </li>
              <li>
                <button type="button" className="landing__foot-link" onClick={() => onLegal('licenses')}>
                  Nyílt forráskódú licencek
                </button>
              </li>
            </ul>
          </nav>
        </div>
        <div className="landing__wrap landing__foot-bottom">
          <p>Nincs fiók, nincs felhő: minden adat ezen a készüléken marad.</p>
          <button type="button" className="landing__top-pill" onClick={top}>
            <UpIcon />
            Vissza a tetejére
          </button>
          {/* The maker's badge, kept in public/badge so it works offline like the rest of the app. */}
          <a className="landing__badge" href="https://tiborhorvath.dev" lang="hu" target="_blank" rel="noopener">
            <img src="/badge/built-by-hu-dark.svg" alt="Készítette: Horváth Tibor, portfólió megnyitása (új lapon)" width="167" height="50" />
          </a>
        </div>
      </footer>
    </>
  );
}

/**
 * `onResume` is set when a child is already saved on this device (the page was opened at / in a browser or from the
 * parents' corner): the start buttons then go straight back to the game instead of asking for a first child.
 */
export function Landing({ onStart, onResume }: { onStart: (kid: KidDraft) => void; onResume?: () => void }) {
  const [asking, setAsking] = useState(false);
  const [sheetsFor, setSheetsFor] = useState<AgeBand | null>(null);
  const [legal, setLegal] = useState<LegalView | null>(null);
  const installed = useInstallState() === 'installed';
  const ask = onResume ?? (() => setAsking(true));
  const back = onResume ? 'Vissza a játékhoz' : undefined;
  const page = useRef<HTMLDivElement>(null);

  return (
    <>
      <div className="landing" ref={page}>
        {asking && <FirstKid onCreate={onStart} onCancel={() => setAsking(false)} />}
        <Header page={page} installed={installed} onStart={ask} back={back} />

        <main>
          <section className="landing__hero">
            <div className="landing__wrap landing__hero-row">
              <div className="landing__hero-text">
                <p className="landing__tag landing__in" style={delay(120)}>
                  5–7 éveseknek · magyarul
                </p>
                <h1 className="landing__in landing__in--solid">
                  Számolás, logika, programozás és az óra – játszva, kudarc nélkül.
                </h1>
                <p className="landing__lead landing__in landing__in--solid" style={delay(280)}>
                  Fejlesztő játékok tabletre és telefonra. Csepi, a vízcsepp a Számkertben, Csavar, a robot a Műhelyben, Kakukk, a kakukk az Óratoronyban, Pötty, a katica pedig a Festőműhelyben várja a gyerkőcöket. Ők választanak szigetet, a feladatok
                  nehézsége pedig észrevétlenül alkalmazkodik hozzájuk.
                </p>
                <StartButton onStart={ask} className="landing__in" style={delay(360)}>
                  {back}
                </StartButton>
                <HeroSheets onOpen={setSheetsFor} className="landing__in" style={delay(440)} />
                <ul className="landing__highlights landing__in" style={delay(520)}>
                  {HIGHLIGHTS.map((h) => (
                    <li key={h}>
                      <Check />
                      {h}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="landing__hero-art" aria-hidden="true">
                <div className="landing__island landing__island--tower landing__pop" style={delay(300)}>
                  <Kakukk mood="cheer" width={124} className="landing__hop" />
                </div>
                <div className="landing__island landing__island--studio landing__pop" style={delay(360)}>
                  <Potty mood="cheer" width={112} className="landing__hop landing__hop--late" />
                </div>
                <div className="landing__island landing__island--garden landing__pop" style={delay(420)}>
                  <Csepi mood="cheer" width={150} className="landing__hop" />
                </div>
                <div className="landing__island landing__island--robot landing__pop" style={delay(540)}>
                  <Csavar mood="cheer" width={150} className="landing__hop landing__hop--late" />
                </div>
              </div>
            </div>
          </section>

          <NameStory />

          <section className="landing__section" aria-labelledby="l-worlds">
            <div className="landing__wrap">
              <h2 id="l-worlds" className="landing__reveal">
                Négy sziget, huszonhat játék
              </h2>
              <p className="landing__intro landing__reveal">Nincsenek lezárt világok, a gyerkőcök szabadon evezhetnek bármelyik szigetre. Az app mindig ott nyílik meg, ahol legutóbb jártak.</p>
              <div className="landing__worlds">
                <article className="landing__world landing__world--garden landing__reveal">
                  <div className="landing__world-head">
                    <Csepi mood="smile" width={64} />
                    <div>
                      <h3>Számkertész</h3>
                      <p>Csepivel · számok, számolás és minták</p>
                    </div>
                  </div>
                  <GameList games={GARDEN_GAMES} />
                  <p>
                    <b>A jutalom:</b> minden jól megoldott feladat egy mag, amit a gyerkőc a saját Kiskertjébe ültethet, hogy új vendégeket csalogasson oda.
                  </p>
                </article>
                <article className="landing__world landing__world--robot landing__reveal">
                  <div className="landing__world-head">
                    <Csavar mood="smile" width={64} />
                    <div>
                      <h3>Robotműhely</h3>
                      <p>Csavarral · programozás és logika</p>
                    </div>
                  </div>
                  <GameList games={ROBOT_GAMES} />
                  <p>
                    <b>A jutalom:</b> minden négy sikeres kör egy csavart ér, amiből a gyerkőc saját robotot építhet a polcára.
                  </p>
                </article>
                <article className="landing__world landing__world--tower landing__reveal">
                  <div className="landing__world-head">
                    <Kakukk mood="smile" width={56} />
                    <div>
                      <h3>Óratorony</h3>
                      <p>Kakukkal · napszakok, napok és az óra</p>
                    </div>
                  </div>
                  <GameList games={TOWER_GAMES} />
                  <p>
                    <b>A jutalom:</b> minden második jó válasz egy harangot ér, amiből a gyerkőc felépíti a Kisváros házait a toronyóra körül.
                  </p>
                </article>
                <article className="landing__world landing__world--studio landing__reveal">
                  <div className="landing__world-head">
                    <Potty mood="smile" width={60} />
                    <div>
                      <h3>Festőműhely</h3>
                      <p>Pöttyel · ügyes kéz, vonalak, írás előtt</p>
                    </div>
                  </div>
                  <GameList games={STUDIO_GAMES} />
                  <p>
                    <b>A jutalom:</b> minden második feladat egy festéket ér, amivel a gyerkőc kifesti és bekeretezi a Képtár képeit. Tollal (stylusszal) a legjobb, de ujjal is megy.
                  </p>
                </article>
              </div>
            </div>
          </section>

          <section className="landing__section landing__section--soft" aria-labelledby="l-how">
            <div className="landing__wrap">
              <h2 id="l-how" className="landing__reveal">
                Így tanulnak a gyerkőcök észrevétlenül
              </h2>
              <div className="landing__principles">
                {PRINCIPLES.map((p) => (
                  <div key={p.title} className="landing__principle landing__reveal">
                    <span className={`landing__icon landing__icon--${p.tone}`}>
                      <svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        {p.icon}
                      </svg>
                    </span>
                    <h3>{p.title}</h3>
                    <p>{p.text}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="landing__section" aria-labelledby="l-parents">
            <div className="landing__wrap landing__parents">
              <div className="landing__parents-text landing__reveal">
                <h2 id="l-parents">A szülői sarok a tiétek</h2>
                <p className="landing__intro">
                  Egy szorzós kapu védi, amit egy 5–7 éves még nem tud kinyitni. Egyetlen készüléken akár hat gyerkőc is játszhat, mindegyik a saját tempójában és profiljával.
                </p>
              </div>
              <ul className="landing__features">
                {PARENTS.map((f) => (
                  <li key={f.title} className="landing__reveal">
                    <span className={`landing__icon landing__icon--${f.tone}`}>
                      <svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        {f.icon}
                      </svg>
                    </span>
                    <h3>{f.title}</h3>
                    <p>{f.text}</p>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <Sheets onOpen={setSheetsFor} />

          <Install />

          <section className="landing__section landing__section--tight landing__end">
            <div className="landing__wrap landing__reveal">
              <h2>Hova evezünk ma?</h2>
              <StartButton onStart={ask}>{back}</StartButton>
            </div>
          </section>
        </main>

        <Footer page={page} installed={installed} onLegal={setLegal} />
      </div>

      {sheetsFor && (
        <div className="landing__print">
          <Suspense fallback={null}>
            <PrintArea guestAge={sheetsFor} onClose={() => setSheetsFor(null)} />
          </Suspense>
        </div>
      )}

      {legal && (
        <div className="landing__print">
          <LegalSheet start={legal} onClose={() => setLegal(null)} />
        </div>
      )}
    </>
  );
}
