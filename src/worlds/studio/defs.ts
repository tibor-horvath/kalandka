import type { GameDefsOf } from '../types';
import { BEADS_LEVELS } from './games/beads';
import { CUT_LEVELS } from './games/cut';
import { DOTS_LEVELS } from './games/dots';
import { LINES_LEVELS } from './games/lines';
import { ROAD_LEVELS } from './games/road';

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
      ageStart: { '7+': 1 },
      stickers: [
        { from: 0, mark: '→', label: 'Egyenes út', praise: 'Végigvezetted az autót az úton!' },
        { from: 1, mark: 'S', label: 'Kanyarok', praise: 'A kanyarokban is az úton maradtál!' },
        { from: 2, mark: '≡', label: 'Keskeny út', praise: 'A keskeny úton is ügyesen vezetsz!' },
        { from: 3, mark: '〰', label: 'Hullámos út', praise: 'A hullámos úton sem tértél le!' },
        { from: 4, mark: '⟲', label: 'Szerpentin', praise: 'A szerpentinen is végigértél!' }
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
      ageStart: { '6': 1, '7+': 2 },
      stickers: [
        { from: 0, mark: '—', label: 'Egyenes vonal', praise: 'Egyenes vonalat húzol!' },
        { from: 1, mark: '∿', label: 'Hullám', praise: 'Hullámot és íveket is rajzolsz!' },
        { from: 2, mark: '⋀⋀', label: 'Cikcakk', praise: 'A cikcakk és a lépcső is megy!' },
        { from: 3, mark: 'ℓℓ', label: 'Hurkok', praise: 'Hurkokat is rajzolsz, mint az írásban!' },
        { from: 4, mark: '@', label: 'Csiga', praise: 'Még a csigát is végigrajzoltad!' }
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
    look: { skill: 'pontösszekötés, számsor 20-ig', glyph: '1·2·3', tile: 'pa-tile--sun', color: '#7A4FB5', ink: '#FFFFFF', albumName: 'Pontról pontra' },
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
      ageStart: { '6': 1, '7+': 2 },
      stickers: [
        { from: 0, mark: '5', label: 'Öt pont', praise: 'Összekötötted a pontokat, és kész a kép!' },
        { from: 1, mark: '9', label: 'Kilenc pont', praise: 'Már kilenc pontot is összekötsz!' },
        { from: 2, mark: '12', label: 'Tizenkét pont', praise: 'Tizenkét pontot is sorban összekötsz!' },
        { from: 3, mark: '15', label: 'Tizenöt pont', praise: 'Tizenöt pontból rajzoltál képet!' },
        { from: 4, mark: '20', label: 'Húsz pont', praise: 'Húsz pontot is összekötöttél!' }
      ]
    }
  },
  beads: {
    look: { skill: 'finom ujjmozgás, pontos elengedés', glyph: '●●●', tile: 'pa-tile--blue', color: '#4FB7B3', ink: '#10233A', albumName: 'Gyöngy­fűzés' },
    ladder: {
      levels: BEADS_LEVELS,
      up: 4,
      down: 3,
      stepWords: { good: 'felfűzött sor', hard: 'nehéz sor', note: 'ha megmutattatta a következő gyöngyöt, vagy háromszor is visszagurult egy gyöngy' },
      notes: {
        where: 'A Gyöngyfűzésben',
        unit: 'sor',
        hard: 'A legutóbbi soroknál a gyöngyök gyakran visszagurultak: mellé engedte el vagy rossz színt választott.',
        home: 'Fűzzetek tésztát vagy nagy fagyöngyöt cipőfűzőre, minta szerint!'
      },
      ageStart: { '7+': 1 },
      stickers: [
        { from: 0, mark: '●●●', label: 'Három gyöngy', praise: 'Felfűzted az első gyöngysort!' },
        { from: 1, mark: '5', label: 'Öt gyöngy', praise: 'Öt gyöngyöt is sorba fűzöl!' },
        { from: 2, mark: '•', label: 'Kis gyöngyök', praise: 'A kisebb gyöngyöket is felfűzöd!' },
        { from: 3, mark: '·', label: 'Apró gyöngyök', praise: 'Még az apró gyöngyök is mennek!' },
        { from: 4, mark: '●○', label: 'Minta', praise: 'Ismétlődő mintát fűztél!' }
      ]
    }
  }
} satisfies GameDefsOf<'studio'>;
