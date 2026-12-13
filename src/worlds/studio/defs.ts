import type { GameDefsOf } from '../types';
import { COLOUR_LEVELS, COPY_LEVELS, CUT_LEVELS, DOTS_LEVELS, LINES_LEVELS, MAZE_LEVELS, ROAD_LEVELS } from './games/levels';

// What shared code needs to know about each Festőműhely game (see worlds/types.ts). A drawing task "needed help"
// when the child asked to be shown the way, or when much of the line went outside the band (see neededHelp).

const LINE_NOTE = 'ha megmutattatta az utat, vagy a vonal több mint harmada kilógott';

export const studioDefs = {
  road: {
    look: { skill: 'vonalvezetés, szem-kéz koordináció', glyph: '〰', tile: 'pa-tile--sky', color: '#2E86DE', ink: '#FFFFFF', albumName: 'Kanyar­gós út' },
    ladder: {
      levels: ROAD_LEVELS,
      up: 4,
      down: 3,
      stepWords: { good: 'úton maradó út', hard: 'nehéz út', note: LINE_NOTE },
      notes: {
        where: 'A Kanyargós úton',
        unit: 'út',
        hard: 'A legutóbbi utakon a vonal gyakran letért az útról.',
        home: 'Rajzoljatok krétával kanyargós utat az udvaron, és vezessétek végig rajta a kisautót!'
      },
      penFrom: 5,
      ageStart: { '7+': 1 },
      stickers: [
        { from: 0, mark: '→', label: 'Egyenes út', praise: 'Végigvezetted az autót az úton!' },
        { from: 1, mark: 'S', label: 'Kanyarok', praise: 'A kanyarokban is az úton maradtál!' },
        { from: 2, mark: '≡', label: 'Keskeny út', praise: 'A keskeny úton is ügyesen vezetsz!' },
        { from: 3, mark: '〰', label: 'Hullámos út', praise: 'A hullámos úton sem tértél le!' },
        { from: 4, mark: '⟲', label: 'Szerpentin', praise: 'A szerpentinen is végigértél!' },
        { from: 5, mark: '≈', label: 'Keskeny hullámok', praise: 'A keskeny, hullámos úton is pontosan vezetsz!' },
        { from: 6, mark: '⟳', label: 'Keskeny szerpentin', praise: 'A keskeny szerpentinen is úton maradtál!' }
      ]
    }
  },
  lines: {
    look: { skill: 'írás-előkészítő vonalak', glyph: '∿', tile: 'pa-tile--pink', color: '#D9485F', ink: '#FFFFFF', albumName: 'Vonal­varázs' },
    ladder: {
      levels: LINES_LEVELS,
      up: 4,
      down: 3,
      stepWords: { good: 'szép vonal', hard: 'nehéz vonal', note: LINE_NOTE },
      notes: {
        where: 'A Vonalvarázsban',
        unit: 'vonal',
        hard: 'A legutóbbi vonalaknál a vonal gyakran kilógott a sávból.',
        home: 'Rajzoljatok együtt hullámot, cikcakkot és hurkokat egy nagy papírra, vastag zsírkrétával!'
      },
      penFrom: 5,
      ageStart: { '6': 1, '7+': 2 },
      stickers: [
        { from: 0, mark: '—', label: 'Egyenes vonal', praise: 'Egyenes vonalat húzol!' },
        { from: 1, mark: '∿', label: 'Hullám', praise: 'Hullámot és íveket is rajzolsz!' },
        { from: 2, mark: '⋀⋀', label: 'Cikcakk', praise: 'A cikcakk és a lépcső is megy!' },
        { from: 3, mark: 'ℓℓ', label: 'Hurkok', praise: 'Hurkokat is rajzolsz, mint az írásban!' },
        { from: 4, mark: '@', label: 'Csiga', praise: 'Még a csigát is végigrajzoltad!' },
        { from: 5, mark: '┄', label: 'Vékony sáv', praise: 'A vékony sávban is pontosan rajzolsz!' },
        { from: 6, mark: '✎', label: 'Hajszálpontos', praise: 'Hajszálpontosan rajzoltál, mint egy igazi író!' }
      ]
    }
  },
  cut: {
    look: { skill: 'pontos, lassú kézmozgás', glyph: '✂', tile: 'pa-tile--sand', color: '#F2B33D', ink: '#10233A' },
    ladder: {
      levels: CUT_LEVELS,
      up: 4,
      down: 3,
      stepWords: { good: 'pontos vágás', hard: 'nehéz vágás', note: LINE_NOTE },
      notes: {
        where: 'Az Ollócskában',
        unit: 'vágás',
        hard: 'A legutóbbi vágásoknál az olló gyakran letért a vonalról.',
        home: 'Gyerekollóval vágjatok egyenes, majd hullámos csíkokat színes papírból, és ragasszatok belőlük képet!'
      },
      ageStart: { '7+': 1 },
      stickers: [
        { from: 0, mark: '✂', label: 'Egyenes vágás', praise: 'Egyenesen vágsz!' },
        { from: 1, mark: '∠', label: 'Törött vonal', praise: 'A sarkoknál is pontosan vágsz!' },
        { from: 2, mark: '∿', label: 'Hullámos vágás', praise: 'A hullámot is kivágod!' },
        { from: 3, mark: '⋀', label: 'Cikcakk', praise: 'A cikcakkot is pontosan vágod!' },
        { from: 4, mark: '♥', label: 'Körbevágás', praise: 'Körbe is vágsz, mint egy igazi kis mester!' }
      ]
    }
  },
  dots: {
    look: { skill: 'pontösszekötés, számsor 20-ig, kettesével, ábécé', glyph: '1·2·3', tile: 'pa-tile--sun', color: '#7A4FB5', ink: '#FFFFFF', albumName: 'Pontról pontra' },
    ladder: {
      levels: DOTS_LEVELS,
      up: 4,
      down: 3,
      stepWords: { good: 'kész kép', hard: 'nehéz kép', note: LINE_NOTE },
      notes: {
        where: 'A Pontról pontra játékban',
        unit: 'kép',
        hard: 'A legutóbbi képeknél a vonalak gyakran elhajlottak a pontok között.',
        home: 'Rajzolj neki pontokat számokkal egy papírra, és kösse össze őket ceruzával!'
      },
      penFrom: 5,
      ageStart: { '6': 1, '7+': 2 },
      stickers: [
        { from: 0, mark: '5', label: 'Öt pont', praise: 'Összekötötted a pontokat, és kész a kép!' },
        { from: 1, mark: '9', label: 'Kilenc pont', praise: 'Már kilenc pontot is összekötsz!' },
        { from: 2, mark: '12', label: 'Tizenkét pont', praise: 'Tizenkét pontot is sorban összekötsz!' },
        { from: 3, mark: '15', label: 'Tizenöt pont', praise: 'Tizenöt pontból rajzoltál képet!' },
        { from: 4, mark: '20', label: 'Húsz pont', praise: 'Húsz pontot is összekötöttél!' },
        { from: 5, mark: '·─·', label: 'Egyenes vonalak', praise: 'Egyenes vonalakkal kötöd össze a pontokat!' },
        { from: 6, mark: '·✦·', label: 'Hajszálpontos kép', praise: 'Hajszálpontos vonalakból rajzoltál képet!' },
        { from: 7, mark: '2·4·6', label: 'Kettesével', praise: 'Kettesével számolva is összekötöd a pontokat!' },
        { from: 8, mark: 'A·B·C', label: 'Betűről betűre', praise: 'Az ábécé sorrendjében is összekötöd a pontokat!' },
        { from: 9, mark: '1+2', label: 'Két részben', praise: 'Két részből álló képet is megrajzoltál!' }
      ]
    }
  },
  copy: {
    look: { skill: 'formamásolás minta után, vezetővonal nélkül', glyph: '✚', tile: 'pa-tile--blue', color: '#4FB7B3', ink: '#10233A', albumName: 'Forma­másoló' },
    ladder: {
      levels: COPY_LEVELS,
      up: 4,
      down: 3,
      stepWords: { good: 'jó másolat', hard: 'nehéz forma', note: 'ha megmutattatta, hogyan kell rajzolni, vagy a rajz kevéssé hasonlított a mintára' },
      notes: {
        where: 'A Formamásolóban',
        unit: 'forma',
        hard: 'A legutóbbi formáknál a rajz gyakran eltért a mintától: hiányzott egy része, elfordult, vagy több vonal került rá.',
        home: 'Rajzoljatok egymásnak formát (kereszt, négyzet, háromszög) egy lap tetejére, és a másik másolja le alá: nem átrajzolva, csak nézve!'
      },
      ageStart: { '6': 1, '7+': 2 },
      stickers: [
        { from: 0, mark: '|○', label: 'Vonalak és kör', praise: 'Lerajzoltad a vonalakat és a kört!' },
        { from: 1, mark: '✚', label: 'Kereszt és négyzet', praise: 'A keresztet, a négyzetet és a téglalapot is lerajzolod!' },
        { from: 2, mark: '△', label: 'Ferde vonalak', praise: 'A ferde vonal, az iksz és a háromszög is megy!' },
        { from: 3, mark: '⌂', label: 'Összetett formák', praise: 'Házikót, nyilat, fenyőfát is másolsz!' },
        { from: 4, mark: '⊞', label: 'Ablak és boríték', praise: 'Ablakot, borítékot, lépcsőt is pontosan másolsz!' },
        { from: 5, mark: '◇', label: 'Rombusz és hatszög', praise: 'A rombusz, a hatszög és a két karika is megy!' },
        { from: 6, mark: '☆', label: 'Csillag és szív', praise: 'Még a csillagot és a szívet is lerajzoltad, mint egy igazi kis rajzoló!' }
      ]
    }
  },
  maze: {
    look: { skill: 'tervezés, vonalvezetés', glyph: '⌗', tile: 'pa-tile--sky', color: '#2E86DE', ink: '#FFFFFF', albumName: 'Út­vesztő' },
    ladder: {
      levels: MAZE_LEVELS,
      up: 4,
      down: 3,
      stepWords: { good: 'megtalált út', hard: 'nehéz útvesztő', note: 'ha megmutattatta az utat, vagy a vonal több mint harmada átment a falon; a zsákutcába tévedés nem számít' },
      notes: {
        where: 'Az Útvesztőben',
        unit: 'útvesztő',
        hard: 'A legutóbbi útvesztőknél a vonal gyakran átment a falon. A zsákutcába tévedés nem hiba, így tervez ebben a korban; a falnál viszont meg kell fordulni.',
        home: 'Rajzoljatok egymásnak útvesztőt: egyikőtök rajzolja, a másik ceruzával keresse meg benne az utat!'
      },
      penFrom: 4,
      ageStart: { '6': 1, '7+': 2 },
      stickers: [
        { from: 0, mark: '⌗', label: 'Első útvesztő', praise: 'Kijutottál az első útvesztőből!' },
        { from: 1, mark: '⑂', label: 'Elágazások', praise: 'Az elágazásoknál is jó felé mész!' },
        { from: 2, mark: '↯', label: 'Hosszú út', praise: 'A hosszú úton is végigértél!' },
        { from: 3, mark: '≡', label: 'Keskeny folyosók', praise: 'A keskeny folyosókon is a falak között maradsz!' },
        { from: 4, mark: '▦', label: 'Nagy útvesztő', praise: 'Még a nagy útvesztőből is kitaláltál!' }
      ]
    }
  },
  colour: {
    look: { skill: 'színezés a vonalon belül, ceruzafogás', glyph: '🖍', tile: 'pa-tile--pink', color: '#7A4FB5', ink: '#FFFFFF', albumName: 'Kifestő' },
    ladder: {
      levels: COLOUR_LEVELS,
      up: 4,
      down: 3,
      stepWords: { good: 'szépen kiszínezett kép', hard: 'nehéz kép', note: 'ha megmutattatta, mi maradt, vagy a szín több mint harmada kiment a vonalon' },
      notes: {
        where: 'A Kifestőben',
        unit: 'kép',
        hard: 'A legutóbbi képeknél a szín gyakran kiment a vonalon: a kis részeknél még gyors a kéz.',
        home: 'Színezzetek együtt egy kifestőt vastag zsírkrétával: előbb a rész szélét körbe, lassan, aztán a belsejét!'
      },
      ageStart: { '6': 1, '7+': 2 },
      stickers: [
        { from: 0, mark: '●', label: 'Nagy foltok', praise: 'Kiszínezted az első képet!' },
        { from: 1, mark: '◐', label: 'Több rész', praise: 'Minden részt kiszínezel, a vonalon belül!' },
        { from: 2, mark: '✿', label: 'Sok rész', praise: 'Sok kis részt is kiszínezel!' },
        { from: 3, mark: '•', label: 'Apró részek', praise: 'Az apró részek is mennek!' },
        { from: 4, mark: '★', label: 'Mesterkép', praise: 'Egy egész részletes képet kiszíneztél!' }
      ]
    }
  }
} satisfies GameDefsOf<'studio'>;
