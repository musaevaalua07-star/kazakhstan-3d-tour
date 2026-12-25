import { clamp, fbm2D, ridged2D, smoothRange } from '../utils/noise';

// Shared river centerline for Charyn Canyon so terrain, water, and tourist stay perfectly aligned
export function getCharynRiverCenterX(z) {
  return Math.sin(z * 0.032) * 12 + Math.cos(z * 0.017) * 5;
}

// Shared elongated gorge centerline for Kolsai Lakes
export function getKolsaiGorgeCenterX(z) {
  return Math.sin(z * 0.024) * 9;
}

export const LANDMARKS = [
  {
    id: 'charyn',
    order: 1,
    name: 'Шарын шатқалы',
    shortName: 'Шарын',
    subtitle: 'Қамалдар аңғары • Алматы облысы',
    elevation: '1 150 м',
    coordinates: '43.3510° N, 79.0794° E',
    terrainType: 'gravel',
    terrainLabel: 'Құмтас пен қиыршық тас',
    waterLevel: -1.35,
    accent: '#d96b38',
    cardGradient: 'linear-gradient(135deg, #b84a27 0%, #e08e45 55%, #2a9d8f 100%)',
    spawn: { x: 19.5, z: 24, yaw: Math.PI },
    walkBounds: { minX: -28, maxX: 38, minZ: -52, maxZ: 44 },
    freeCamera: { pos: [26, 15, 36], target: [2, 4, -12] },
    facts: [
      'Шарын шатқалының жасы шамамен 12 миллион жылға тең — ол шөгінді қызыл құмтастан жел мен судың әсерінен қалыптасқан.',
      'Атақты «Қамалдар аңғары» бөлігінде биіктігі 150–300 метрге жететін ертегідегі мұнараларға ұқсас жартастар орналасқан.',
      'Шатқал түбінде көгілдір Шарын өзені ағады, ал оның бойында мұз дәуірінен сақталған сирек соғды шағаны өседі.',
    ],
    autoWalkPath: [
      [19.8, 28],
      [17.2, 14],
      [12.0, 0],
      [6.2, -14],
      [1.8, -28],
      [-0.5, -36],
      [4.5, -22],
      [10.8, -6],
      [16.2, 12],
    ],
    lighting: {
      day: {
        sunPos: [65, 58, 25],
        sunColor: '#fff2d6',
        sunIntensity: 2.35,
        ambientColor: '#ffdcb8',
        ambientIntensity: 0.65,
        hemiSky: '#87c5f0',
        hemiGround: '#a05532',
        hemiIntensity: 0.7,
        fogColor: '#e7c6a2',
        fogNear: 52,
        fogFar: 225,
        skyTop: '#2a78be',
        skyMid: '#7cb7df',
        skyHorizon: '#f0cca5',
        sunGlow: '#ffe0a3',
      },
      sunset: {
        sunPos: [-78, 17, -45],
        sunColor: '#ff7e3d',
        sunIntensity: 2.6,
        ambientColor: '#ff9c6e',
        ambientIntensity: 0.45,
        hemiSky: '#e87957',
        hemiGround: '#592318',
        hemiIntensity: 0.58,
        fogColor: '#c96b4b',
        fogNear: 40,
        fogFar: 205,
        skyTop: '#1f234a',
        skyMid: '#914357',
        skyHorizon: '#f28c4b',
        sunGlow: '#ff9447',
      },
    },
  },
  {
    id: 'kaindy',
    order: 2,
    name: 'Қайыңды көлі',
    shortName: 'Қайыңды',
    subtitle: 'Су асты орманы • Күнгей Алатауы',
    elevation: '1 667 м',
    coordinates: '42.9845° N, 78.4658° E',
    terrainType: 'grass',
    terrainLabel: 'Таулы шөп пен қылқанды соқпақ',
    waterLevel: 0.0,
    accent: '#18a4a8',
    cardGradient: 'linear-gradient(135deg, #1b4d3e 0%, #199a9e 58%, #7be0d6 100%)',
    spawn: { x: 4, z: 22.5, yaw: Math.PI },
    walkBounds: { minX: -36, maxX: 36, minZ: 12, maxZ: 38 },
    freeCamera: { pos: [22, 13, 28], target: [0, 3, -12] },
    facts: [
      'Қайыңды көлі 1911 жылғы Кемин жер сілкінісінен кейін тау жыныстары шатқалды бөгеп, табиғи бөгет түзілуі нәтижесінде пайда болған.',
      'Су бетінен тік көтеріліп тұрған Тянь-Шань шыршаларының ақ діңдері көлдің суық суында шірімей, ғасырдан астам уақыт сақталған.',
      'Көл суы жазда да өте салқын (+6°C шамасында), ал оның әктасты шөгінділері суға ерекше көгілдір-бирюза реңк береді.',
    ],
    autoWalkPath: [
      [-18, 25],
      [-8, 22],
      [4, 21.5],
      [15, 22.5],
      [24, 25.5],
      [16, 29],
      [2, 28],
      [-12, 28.5],
    ],
    lighting: {
      day: {
        sunPos: [55, 68, 40],
        sunColor: '#fff9eb',
        sunIntensity: 2.2,
        ambientColor: '#cdeae7',
        ambientIntensity: 0.62,
        hemiSky: '#86c8ec',
        hemiGround: '#2f5744',
        hemiIntensity: 0.72,
        fogColor: '#b7dce0',
        fogNear: 50,
        fogFar: 215,
        skyTop: '#246fb5',
        skyMid: '#6db5de',
        skyHorizon: '#cde7e8',
        sunGlow: '#fff4d6',
      },
      sunset: {
        sunPos: [-72, 16, -55],
        sunColor: '#ff9658',
        sunIntensity: 2.35,
        ambientColor: '#f5a57a',
        ambientIntensity: 0.42,
        hemiSky: '#c7706d',
        hemiGround: '#1e332d',
        hemiIntensity: 0.55,
        fogColor: '#b6796d',
        fogNear: 42,
        fogFar: 195,
        skyTop: '#1b264d',
        skyMid: '#774c66',
        skyHorizon: '#eb9668',
        sunGlow: '#ffa563',
      },
    },
  },
  {
    id: 'burabay',
    order: 3,
    name: 'Бурабай — Жұмбақтас',
    shortName: 'Бурабай',
    subtitle: 'Оқжетпес пен Көкше • Ақмола облысы',
    elevation: '321 м',
    coordinates: '53.0846° N, 70.2782° E',
    terrainType: 'grass',
    terrainLabel: 'Қарағайлы жағалау мен гранит',
    waterLevel: 0.0,
    accent: '#2e8b76',
    cardGradient: 'linear-gradient(135deg, #275c48 0%, #3d998d 55%, #b5d4c5 100%)',
    spawn: { x: 0, z: 25.5, yaw: Math.PI },
    walkBounds: { minX: -40, maxX: 40, minZ: 15, maxZ: 40 },
    freeCamera: { pos: [-24, 14, 28], target: [2, 5, -20] },
    facts: [
      'Көл ортасындағы Жұмбақтас жартасы бір қырынан желбіреген шашты жас қызға, ал басқа қырынан көне сфинкске ұқсайды.',
      'Артқы көріністегі биік Оқжетпес шыңының атауы «атқан оқ жетпейтін биік жартас» деген көне қазақ аңызынан шыққан.',
      'Бурабай өңірі 14 ірі көл мен көпғасырлық қарағай ормандары үйлескен ерекше табиғи оазис саналады.',
    ],
    autoWalkPath: [
      [-24, 26],
      [-12, 23.5],
      [0, 23],
      [13, 24],
      [25, 27],
      [17, 31],
      [0, 29.5],
      [-17, 30.5],
    ],
    lighting: {
      day: {
        sunPos: [62, 62, 38],
        sunColor: '#fff9ed',
        sunIntensity: 2.15,
        ambientColor: '#d7ebe9',
        ambientIntensity: 0.65,
        hemiSky: '#8cc7eb',
        hemiGround: '#3e5e46',
        hemiIntensity: 0.72,
        fogColor: '#c9e0e3',
        fogNear: 56,
        fogFar: 235,
        skyTop: '#2c76bc',
        skyMid: '#7cbce2',
        skyHorizon: '#d7e8eb',
        sunGlow: '#fff5d9',
      },
      sunset: {
        sunPos: [-80, 15, -52],
        sunColor: '#ff9c63',
        sunIntensity: 2.3,
        ambientColor: '#f0ab86',
        ambientIntensity: 0.44,
        hemiSky: '#d48272',
        hemiGround: '#27362b',
        hemiIntensity: 0.56,
        fogColor: '#c48978',
        fogNear: 46,
        fogFar: 210,
        skyTop: '#1d274f',
        skyMid: '#865770',
        skyHorizon: '#f29f72',
        sunGlow: '#ffad6e',
      },
    },
  },
  {
    id: 'bal',
    order: 4,
    name: 'Үлкен Алматы көлі',
    shortName: 'Алматы көлі',
    subtitle: 'Іле Алатауы • Биік таулы мұздық көл',
    elevation: '2 511 м',
    coordinates: '43.0506° N, 76.9850° E',
    terrainType: 'rock',
    terrainLabel: 'Таулы тас және гранит жағалау',
    waterLevel: 0.0,
    accent: '#0ea5c6',
    cardGradient: 'linear-gradient(135deg, #1b4f72 0%, #19b5cf 58%, #dff6fb 100%)',
    spawn: { x: -4, z: 24.5, yaw: Math.PI },
    walkBounds: { minX: -38, maxX: 38, minZ: 15, maxZ: 38 },
    freeCamera: { pos: [26, 18, 34], target: [0, 8, -28] },
    facts: [
      'Үлкен Алматы көлі теңіз деңгейінен 2 511 метр биіктікте орналасқан және мұздықтардың еруінен қоректенеді.',
      'Жыл мезгілі мен күн сәулесіне қарай көлдің түсі ашық жасылдан қанық бирюза-көгілдір реңкке дейін құбылып тұрады.',
      'Көлді үш айбынды қарлы шың қоршап тұр: Кеңестер шыңы (4 317 м), Озёрный (4 110 м) және Турист шыңы (3 954 м).',
    ],
    autoWalkPath: [
      [-22, 26],
      [-10, 23.5],
      [3, 23],
      [16, 24.5],
      [25, 27.5],
      [14, 30.5],
      [-2, 29.5],
      [-16, 30],
    ],
    lighting: {
      day: {
        sunPos: [58, 72, 48],
        sunColor: '#ffffff',
        sunIntensity: 2.35,
        ambientColor: '#d9f0fc',
        ambientIntensity: 0.68,
        hemiSky: '#7cc2f2',
        hemiGround: '#596b78',
        hemiIntensity: 0.78,
        fogColor: '#c9e5f5',
        fogNear: 68,
        fogFar: 270,
        skyTop: '#1658a8',
        skyMid: '#5ea7e3',
        skyHorizon: '#d3ecfa',
        sunGlow: '#fffdf2',
      },
      sunset: {
        sunPos: [-85, 18, -42],
        sunColor: '#ff9666',
        sunIntensity: 2.45,
        ambientColor: '#f2b097',
        ambientIntensity: 0.45,
        hemiSky: '#cc7b82',
        hemiGround: '#323c4a',
        hemiIntensity: 0.6,
        fogColor: '#bf8b8c',
        fogNear: 56,
        fogFar: 245,
        skyTop: '#18244d',
        skyMid: '#74527a',
        skyHorizon: '#f09c7d',
        sunGlow: '#ffae7a',
      },
    },
  },
  {
    id: 'bozzhyra',
    order: 5,
    name: 'Бозжыра шатқалы',
    shortName: 'Бозжыра',
    subtitle: 'Үстірт үстірті • Маңғыстау',
    elevation: '287 м',
    coordinates: '43.4139° N, 54.0706° E',
    terrainType: 'gravel',
    terrainLabel: 'Ақ борлы тақтатас пен дала топырағы',
    waterLevel: null,
    accent: '#c8a97e',
    cardGradient: 'linear-gradient(135deg, #8f7b66 0%, #d8cbb8 55%, #f3efe6 100%)',
    spawn: { x: 2, z: 31, yaw: Math.PI },
    walkBounds: { minX: -46, maxX: 46, minZ: -26, maxZ: 44 },
    freeCamera: { pos: [28, 18, 36], target: [0, 8, -42] },
    facts: [
      'Бозжыра — миллиондаған жыл бұрын ежелгі Тетис мұхитының түбінде түзілген ақ бор мен әктас жартастарынан тұратын ғажайып алқап.',
      'Аңғардың басты символы — шөл даланың ортасынан 200 метрден аса биіктікке шаншыла көтерілген қос «Азу» (Азу таулар) шыңы.',
      'Өзінің ақшыл-сарғыш бедері мен шексіз дала көкжиегі арқасында Бозжыра жиі «Жердегі Марс» деп аталады.',
    ],
    autoWalkPath: [
      [-22, 26],
      [-8, 22],
      [6, 20],
      [20, 14],
      [18, 0],
      [4, -8],
      [-10, -4],
      [-20, 10],
    ],
    lighting: {
      day: {
        sunPos: [76, 62, 32],
        sunColor: '#fff7e8',
        sunIntensity: 2.45,
        ambientColor: '#f2e8d8',
        ambientIntensity: 0.72,
        hemiSky: '#8cc7ef',
        hemiGround: '#bda990',
        hemiIntensity: 0.78,
        fogColor: '#e8dfd0',
        fogNear: 68,
        fogFar: 270,
        skyTop: '#2672ba',
        skyMid: '#7cb8e0',
        skyHorizon: '#ece3d5',
        sunGlow: '#fff1d1',
      },
      sunset: {
        sunPos: [-88, 14, -40],
        sunColor: '#ff8a4c',
        sunIntensity: 2.65,
        ambientColor: '#f5b38c',
        ambientIntensity: 0.48,
        hemiSky: '#e08163',
        hemiGround: '#6b5343',
        hemiIntensity: 0.62,
        fogColor: '#d18868',
        fogNear: 52,
        fogFar: 240,
        skyTop: '#1c244a',
        skyMid: '#8a4c62',
        skyHorizon: '#f2955e',
        sunGlow: '#ffa259',
      },
    },
  },
  {
    id: 'kolsai',
    order: 6,
    name: 'Көлсай көлдері',
    shortName: 'Көлсай',
    subtitle: 'Тянь-Шань маржаны • Күнгей Алатауы',
    elevation: '1 818 м',
    coordinates: '42.9903° N, 78.3239° E',
    terrainType: 'grass',
    terrainLabel: 'Қарағайлы тау соқпағы мен ағаш жағалау',
    waterLevel: 0.0,
    accent: '#0f8c79',
    cardGradient: 'linear-gradient(135deg, #0d4a4f 0%, #118c7e 55%, #65d6b8 100%)',
    spawn: { x: -2, z: 23.5, yaw: Math.PI },
    walkBounds: { minX: -32, maxX: 32, minZ: 14, maxZ: 36 },
    freeCamera: { pos: [20, 15, 32], target: [0, 4, -26] },
    facts: [
      'Көлсай көлдері — Күнгей Алатауында 1 818 м, 2 252 м және 2 850 м биіктікте сатылап орналасқан үш таулы көлден тұратын «Тянь-Шань маржаны».',
      'Көл суы аса мөлдір әрі терең (80 метрге дейін), ал айналасындағы тік жартастар мен қалың Тянь-Шань шыршалары су бетінде айнадай шағылысады.',
      'Көлсай аңғарында Қызыл кітапқа енген қар барысы, тянь-шань қоңыр аюы және сирек кездесетін альпілік гүлдер мекендейді.',
    ],
    autoWalkPath: [
      [-19, 25],
      [-8, 22],
      [3, 21.5],
      [14, 23],
      [21, 26],
      [12, 29.5],
      [-2, 28.5],
      [-14, 29],
    ],
    lighting: {
      day: {
        sunPos: [58, 66, 44],
        sunColor: '#fffbf0',
        sunIntensity: 2.25,
        ambientColor: '#cdece3',
        ambientIntensity: 0.64,
        hemiSky: '#82c5ec',
        hemiGround: '#244d3c',
        hemiIntensity: 0.74,
        fogColor: '#b9dfd9',
        fogNear: 56,
        fogFar: 235,
        skyTop: '#1d66b0',
        skyMid: '#64b2de',
        skyHorizon: '#cce8e4',
        sunGlow: '#fff5d8',
      },
      sunset: {
        sunPos: [-76, 16, -54],
        sunColor: '#ff9457',
        sunIntensity: 2.4,
        ambientColor: '#f2a57c',
        ambientIntensity: 0.44,
        hemiSky: '#c7726e',
        hemiGround: '#1a2e28',
        hemiIntensity: 0.56,
        fogColor: '#b57b70',
        fogNear: 46,
        fogFar: 215,
        skyTop: '#19244d',
        skyMid: '#764d68',
        skyHorizon: '#ed9869',
        sunGlow: '#ffa666',
      },
    },
  },
];

export const LANDMARK_MAP = Object.fromEntries(LANDMARKS.map((l) => [l.id, l]));

/**
 * Deterministic terrain elevation height (y) for each landmark.
 * Used identically by both the 3D terrain mesh generator and the tourist/camera collision solver.
 */
export function getTerrainHeight(landmarkId, x, z) {
  switch (landmarkId) {
    case 'charyn': {
      const centerX = getCharynRiverCenterX(z);
      const dx = x - centerX;
      // River sits on the left side of canyon floor around dx = -6.5
      const riverDist = Math.abs(dx + 6.5);
      const riverCut = -2.4 * (1 - smoothRange(2.2, 7.2, riverDist));

      // Flat walkable canyon trail along dx = +4 .. +16
      const absFromCanyon = Math.abs(dx - 2.0);
      const wallFactor = smoothRange(14.5, 42.0, absFromCanyon);

      // Stepped sandstone sedimentary terraces on canyon walls
      const rawWall = Math.pow(wallFactor, 1.35) * 34;
      const strataStep = Math.floor(rawWall / 4.2) * 0.55 + Math.sin(rawWall * 0.85) * 0.65;
      const wallRoughness = ridged2D(x * 0.032 + 5, z * 0.032 - 3, 4) * 14 * wallFactor;
      const floorUndulation = fbm2D(x * 0.05, z * 0.05, 3) * 0.75 * (1 - wallFactor * 0.6);

      // Gentle slope along canyon length
      const canyonSlope = -z * 0.012;
      return canyonSlope + riverCut + rawWall + strataStep * wallFactor + wallRoughness + floorUndulation + 0.35;
    }

    case 'kaindy': {
      // Elliptical sunken lake centered at (0, -14)
      const lx = x / 35;
      const lz = (z + 14) / 29;
      const r = Math.sqrt(lx * lx + lz * lz);

      // Lake bowl depression
      const lakeBowl = -9.5 * (1 - smoothRange(0.55, 1.04, r));

      // Gentle scenic shore trail along z = +16..+34
      const shoreMask = smoothRange(0.95, 1.12, r) * (1 - smoothRange(1.45, 2.0, r)) * smoothRange(4, 18, z);

      // Rising Tian Shan mountain valley walls around the lake
      const slopeStart = smoothRange(1.02, 2.7, r);
      const mountainRidge =
        Math.pow(slopeStart, 1.45) * 44 +
        ridged2D(x * 0.022 + 12, z * 0.022 + 4, 4) * 20 * slopeStart;

      // Keep southern tourist trail gentler
      const southSoften = smoothRange(14, 34, z) * (1 - smoothRange(26, 54, Math.abs(x)));
      const adjustedMountain = mountainRidge * (1 - southSoften * 0.68);

      const micro = fbm2D(x * 0.06, z * 0.06, 3) * (0.45 + slopeStart * 1.4);
      const baseShore = shoreMask * 1.4;

      return lakeBowl + adjustedMountain + baseShore + micro + 0.25;
    }

    case 'burabay': {
      // Wide calm lake centered at (0, -20)
      const lx = x / 54;
      const lz = (z + 20) / 40;
      const r = Math.sqrt(lx * lx + lz * lz);

      // Smooth shallow-to-deep lake basin
      const lakeBowl = -6.5 * (1 - smoothRange(0.72, 1.03, r));

      // Gentle rolling pine hills surrounding the shore
      const hillStart = smoothRange(1.0, 2.3, r);
      const rollingHills =
        Math.pow(hillStart, 1.35) * 26 +
        fbm2D(x * 0.025 + 3, z * 0.025 - 7, 4) * 10 * hillStart;

      // Keep south shoreline gentle and scenic for strolling
      const southBeach = smoothRange(14, 36, z) * (1 - smoothRange(32, 58, Math.abs(x)));
      const adjustedHills = rollingHills * (1 - southBeach * 0.72);

      // Small natural granite rises along the shoreline flanks
      const micro = fbm2D(x * 0.065, z * 0.065, 3) * 0.65;
      return lakeBowl + adjustedHills + micro + 0.2;
    }

    case 'bal': {
      // High-altitude glacial lake centered at (0, -24)
      const lx = x / 45;
      const lz = (z + 24) / 36;
      const r = Math.sqrt(lx * lx + lz * lz);

      const lakeBowl = -10.5 * (1 - smoothRange(0.62, 1.02, r));

      // Dramatic alpine mountain amphitheater rising behind and to the sides
      const alpineWall = smoothRange(1.02, 2.55, r);
      const peakNoise = ridged2D(x * 0.018 + 7, z * 0.018 + 15, 5);
      const backPeakBoost = smoothRange(-10, -78, z);

      let peaks = Math.pow(alpineWall, 1.4) * 52 + peakNoise * 32 * alpineWall;
      peaks += backPeakBoost * (18 + peakNoise * 28);

      // Sculpted silhouette boosts for the 3 iconic peaks behind the lake
      const p1 = Math.exp(-((x + 56) ** 2 + (z + 96) ** 2) / 1400) * 46; // Tourist Peak (left)
      const p2 = Math.exp(-((x - 4) ** 2 + (z + 114) ** 2) / 1700) * 58; // Ozerny Peak (center)
      const p3 = Math.exp(-((x - 62) ** 2 + (z + 92) ** 2) / 1500) * 52; // Sovetov Peak (right)

      // Elevated southern moraine overlook trail (z = 16..38)
      const southOverlook = smoothRange(14, 34, z) * (1 - smoothRange(30, 56, Math.abs(x)));
      const adjustedPeaks = (peaks + p1 + p2 + p3) * (1 - southOverlook * 0.78);
      const moraineShelf = southOverlook * 2.2;

      const rockyMicro = fbm2D(x * 0.07, z * 0.07, 3) * 0.75;
      return lakeBowl + adjustedPeaks + moraineShelf + rockyMicro + 0.3;
    }

    case 'bozzhyra': {
      // Broad arid chalk basin with elevated foreground plateau rim and far Ustyurt escarpments
      const floorNoise = fbm2D(x * 0.028 + 2, z * 0.028 - 4, 4) * 1.4;

      // Foreground plateau terrace (z > 14) gently stepping down to the valley floor
      const frontPlateau = smoothRange(4, 22, z) * 3.4;

      // Vast Ustyurt chalk plateau cliffs encircling the far sides and back horizon
      const backEscarpment = smoothRange(-72, -108, z);
      const sideEscarpment = smoothRange(58, 96, Math.abs(x));
      const escarpment = Math.max(backEscarpment, sideEscarpment * 0.92);

      // Flat-topped mesa silhouette with crisp stepped chalk ledges
      const mesaHeight =
        Math.pow(escarpment, 1.15) * 32 +
        Math.sin(escarpment * Math.PI * 5) * 0.6 * escarpment +
        ridged2D(x * 0.022 + 9, z * 0.022, 4) * 9 * escarpment;

      // Subtle low chalk ridges across the basin floor
      const desertRipples = ridged2D(x * 0.04, z * 0.04, 3) * 1.2 * (1 - smoothRange(10, 26, z));

      return frontPlateau + mesaHeight + desertRipples + floorNoise - 0.6;
    }

    case 'kolsai': {
      // Elongated fjord-like alpine gorge lake curving deep into Kungei Alatau
      const cx = getKolsaiGorgeCenterX(z);
      const dx = Math.abs(x - cx);
      const zLakeMask = smoothRange(-98, -76, z) * (1 - smoothRange(10, 19, z));
      const gorgeWidth = 22 + Math.sin(z * 0.04) * 3.5;

      // Deep glacial lake trough
      const lakeDepth = -11.0 * (1 - smoothRange(gorgeWidth * 0.48, gorgeWidth * 1.06, dx)) * zLakeMask;

      // Steep emerald-forested mountain canyon walls rising on both flanks
      const sideWall = smoothRange(gorgeWidth * 0.92, gorgeWidth + 52, dx);
      const backWall = smoothRange(-78, -118, z);
      const wallFactor = Math.max(sideWall, backWall);

      const ridge =
        Math.pow(wallFactor, 1.38) * 52 +
        ridged2D(x * 0.02 + 19, z * 0.02 - 8, 4) * 22 * wallFactor;

      // Gentle scenic southern shore & boat-pier promenade (z = 16..34)
      const southShelf = smoothRange(14, 34, z) * (1 - smoothRange(24, 50, Math.abs(x)));
      const adjustedRidge = ridge * (1 - southShelf * 0.72);
      const trailLift = southShelf * 1.7;

      const micro = fbm2D(x * 0.055, z * 0.055, 3) * (0.45 + wallFactor * 1.3);
      return lakeDepth + adjustedRidge + trailLift + micro + 0.25;
    }

    default:
      return 0;
  }
}

/**
 * Ensures the tourist stays inside scenic walkable terrain and never walks into deep water.
 */
export function clampTouristPosition(landmarkId, nextX, nextZ, prevX, prevZ) {
  const landmark = LANDMARK_MAP[landmarkId];
  if (!landmark) return { x: nextX, z: nextZ, blocked: false };

  const b = landmark.walkBounds;
  let x = clamp(nextX, b.minX, b.maxX);
  let z = clamp(nextZ, b.minZ, b.maxZ);
  let blocked = false;

  const h = getTerrainHeight(landmarkId, x, z);
  const prevH = getTerrainHeight(landmarkId, prevX, prevZ);

  // Prevent walking into water
  if (landmark.waterLevel !== null && h < landmark.waterLevel + 0.32) {
    // Allow sliding along X or Z independently
    const hx = getTerrainHeight(landmarkId, x, prevZ);
    const hz = getTerrainHeight(landmarkId, prevX, z);
    if (hx >= landmark.waterLevel + 0.32) {
      z = prevZ;
    } else if (hz >= landmark.waterLevel + 0.32) {
      x = prevX;
    } else {
      x = prevX;
      z = prevZ;
      blocked = true;
    }
  }

  // Prevent climbing sheer vertical cliffs (Charyn walls, alpine cliffs)
  const finalH = getTerrainHeight(landmarkId, x, z);
  const maxClimb = landmarkId === 'charyn' ? 7.5 : 14;
  if (finalH > maxClimb && finalH > prevH) {
    const hx = getTerrainHeight(landmarkId, x, prevZ);
    const hz = getTerrainHeight(landmarkId, prevX, z);
    if (hx <= maxClimb) {
      z = prevZ;
    } else if (hz <= maxClimb) {
      x = prevX;
    } else {
      x = prevX;
      z = prevZ;
      blocked = true;
    }
  }

  return { x, z, blocked };
}
