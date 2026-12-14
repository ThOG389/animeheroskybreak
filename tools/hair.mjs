import { tau, tint } from "./mesh.mjs";

const black = "#101127";
const ink = "#191121";
const point = ([x, y, z]) => [x * 0.001, 1.61 + y * 0.001, z * 0.001];
const head = "head";
const hair = "Hair:Surge:crown";

function lock(m, color, from, control, to, width, depth = width * 0.72, surgeScale = 1) {
  const path = [],
    radii = [];
  for (const r of [0.68, 1, 0.88, 0.58, 0.28, 0.001]) {
    const t = path.length / 5;
    path.push(point(from.map((a, i) => a * (1 - t) ** 2 + 2 * control[i] * t * (1 - t) + to[i] * t * t)));
    radii.push([0.001 * r * width, 0.001 * r * depth]);
  }
  m.tube(hair, head, color, path, radii, 9, {
    warp(p, c, b, a, i) {
      const k = Math.sin(a + 1.5);
      const dark = color === black;
      const shade = k > 0.75 ? (dark && i > 1 ? 2.6 : 1.12) : k < 0.25 ? 0.56 : 0.91;
      const u = (i / 5) ** 1.6;
      const bangs = m.name === "Goku" && to[2] > 65;
      const sideburn = Math.abs(to[0]) > 92 && to[1] < 140 && to[2] > 10;
      let tx = p[0];
      let ty = p[1];
      let tz = p[2];
      if (m.name === "Goku") {
        const lift = u * (sideburn ? 0.006 : bangs ? 0.018 : 0.074) * surgeScale;
        const bias = sideburn ? 0 : bangs ? 0.008 * Math.sin((i * Math.PI) / 5) : -lift * 0.36;
        tx = p[0] * (sideburn ? 1 : 0.95);
        ty = p[1] + lift;
        tz = p[2] + bias;
      } else if (m.name === "Luffy") {
        // Gear Five puffs Luffy's hair slightly outward without lifting bangs off his forehead.
        const flare = u * 0.014 * surgeScale;
        const rad = Math.hypot(p[0], p[2]) || 1;
        tx = p[0] + (p[0] / rad) * flare;
        ty = p[1] + (to[2] > 50 ? u * 0.003 : u * 0.016) * surgeScale;
        tz = p[2] + (p[2] / rad) * flare * (to[2] > 50 ? 0.45 : 1);
      } else {
        const lift = u * (sideburn ? 0.003 : 0.014) * surgeScale;
        ty = p[1] + lift;
        tz = p[2] - (sideburn ? 0 : lift * 0.32);
      }
      return [p, tint(c, shade), b, undefined, [tx, ty, tz]];
    },
  });
}

function sideburns(m, color, topY = 212, botY = 98, width = 28) {
  for (const s of [-1, 1]) {
    // Full temple cushion bridging the front bangs to the hair above the ear.
    lock(m, color, [s * 96, topY + 14, 18], [s * 124, topY - 12, 34], [s * 123, 148, 36], width * 1.25, width * 0.95, 0.25);
    lock(m, color, [s * 98, topY + 6, -12], [s * 128, topY - 18, -6], [s * 126, 142, -20], width * 1.3, width, 0.25);
    // Tapered lock running cleanly down in front of the ear.
    lock(m, color, [s * 102, topY - 4, 52], [s * 121, (topY + botY) * 0.52, 62], [s * 116, botY, 44], width, width * 0.72, 0.2);
  }
}

function saiyan(m) {
  const tufts = [
    [[-60, 204, -8], [-160, 255, 8], [-287, 179, 19], 70],
    [[-55, 233, 0], [-150, 346, -14], [-253, 328, -33], 75],
    [[-14, 227, -16], [-8, 372, -82], [-126, 455, -119], 93, 88],
    [[46, 253, -20], [87, 362, -57], [173, 401, -115], 75, 76],
    [[73, 220, -41], [191, 326, -64], [295, 318, -87], 76, 77],
    [[65, 167, -43], [172, 247, -78], [294, 204, -96], 71, 78],
    [[88, 138, -42], [170, 176, -41], [242, 119, -29], 52],
    [[43, 145, -88], [140, 125, -150], [186, 54, -174], 46],
    [[-23, 136, -81], [-126, 140, -139], [-195, 101, -139], 57],
    [[2, 197, -87], [69, 260, -178], [123, 307, -270], 89, 77],
    [[-32, 214, -86], [-131, 245, -144], [-212, 223, -220], 65],
    [[32, 189, -89], [-5, 140, -188], [-85, 158, -252], 69],
    [[17, 131, -70], [-58, 72, -115], [-111, 48, -182], 42],
    // Lower nape & back-fill spikes so the back of the head stays jagged, not rounded.
    [[0, 126, -96], [12, 82, -148], [24, 34, -172], 44, 34, 0.55],
    [[54, 122, -88], [86, 82, -138], [112, 42, -158], 38, 30, 0.55],
    [[-56, 122, -88], [-88, 82, -138], [-114, 42, -156], 38, 30, 0.55],
    [[86, 148, -48], [116, 108, -72], [118, 62, -98], 40, 32, 0.4],
    [[-86, 148, -48], [-116, 108, -72], [-118, 62, -98], 40, 32, 0.4],
    // Front bangs & sweeping temple locks.
    [[-66, 216, 43], [-165, 200, 49], [-205, 122, 86], 42],
    [[-44, 239, 77], [-139, 248, 112], [-133, 119, 135], 46, 43],
    [[-42, 251, 66], [-27, 206, 152], [-109, 134, 154], 50, 39],
    [[-16, 234, 77], [-26, 180, 157], [12, 126, 159], 40, 31],
    [[45, 241, 76], [31, 197, 146], [119, 147, 126], 52, 38],
    [[78, 236, 48], [119, 192, 98], [118, 112, 78], 40, 32],
    [[-78, 234, 48], [-119, 192, 96], [-118, 112, 76], 40, 32],
    [[62, 244, 22], [134, 224, 30], [176, 170, 12], 52, 42],
    [[-62, 244, 22], [-134, 224, 30], [-176, 170, 12], 52, 42],
  ];
  for (const data of tufts) lock(m, black, ...data);
  sideburns(m, black, 218, 92, 31);
}

function strawHat(m) {
  // The brim is turned up at the front so the eyes stay visible in a guard pose.
  function weave(color, rows, id = "Cloth") {
    m.loft(
      id,
      head,
      color,
      rows.map(([y, r, c = color]) => [1.61 + y * 0.001, r * 0.001, r * 0.001, 0, -0.014, head, c]),
      48,
      {
        warp([x, y, z], c, b, a) {
          return [[x, y + 0.205 * z + Math.sin(a * 3) * 0.003, z], tint(c, 1 + Math.cos(a * 24) * 0.075), b];
        },
      },
    );
  }
  weave("#f2a737", [
    [175, 0],
    [174, 184, "#c46719"],
    [183, 230],
    [193, 251],
    [199, 253, "#ffdf78"],
    [202, 247],
    [198, 219],
    [198, 149, "#ffd05d"],
    [281, 144],
    [321, 119, "#ffcf54"],
    [335, 77],
    [338, 0],
  ]);
  weave("#eb0e25", [
    [201, 153, "#8d0e24"],
    [208, 154],
    [245, 152],
    [249, 149, "#ff572d"],
  ]);
  for (let i = 0; i < 5; i++) {
    const r = 245 - i * 14,
      y = 200 - i * 0.95;
    weave(
      "#b96015",
      [
        [y, r],
        [y + 1, r - 1],
        [y, r - 2],
      ],
      "Detail",
    );
  }
  for (let i = 0; i < 4; i++) {
    const y = 254 + i * 8,
      r = 150 - i * 0.5;
    weave(
      "#d67a1b",
      [
        [y, r],
        [y + 2, r],
      ],
      "Detail",
    );
  }
  // Full dark hairline tucked right beneath the tilted straw hat brim.
  m.oval(hair, head, black, [0, 1.805, -0.002], [0.132, 0.056, 0.133], 24);
  // Overlapping shaggy front bangs (keep Luffy's wide eyes clear while eliminating bald gaps).
  for (let i = -6; i <= 6; i++) {
    const a = i * 0.195;
    const u = Math.sin(a),
      v = Math.cos(a);
    const tipY = 148 + (Math.abs(i) % 2 === 0 ? 18 : 4) - (Math.abs(i) >= 5 ? 18 : 0);
    lock(
      m,
      black,
      [u * 102, 214, v * 104],
      [u * 128, 194, v * 130 + 6],
      [u * 136 + 8 * Math.sin(i * 1.7), tipY, v * 135 + 8],
      33,
      20,
      0.7,
    );
  }
  // Temple & sideburn coverage bridging bangs cleanly to the ears.
  sideburns(m, black, 200, 92, 31);
  // Two staggered layers of shaggy side and back hair peeking out beneath the brim.
  for (let i = 0; i < 18; i++) {
    const a = 0.92 + (i * (tau - 1.84)) / 17,
      u = Math.sin(a),
      v = Math.cos(a);
    const jitter = Math.sin(i * 3.1);
    lock(
      m,
      black,
      [u * 104, 178, v * 108],
      [u * 136, 146, v * 140],
      [u * 164, 88 + 26 * jitter, v * 164],
      36,
      26,
      1.1,
    );
  }
  for (let i = 0; i < 13; i++) {
    const a = 1.48 + (i * (tau - 2.96)) / 12,
      u = Math.sin(a),
      v = Math.cos(a);
    lock(
      m,
      black,
      [u * 96, 138, v * 102],
      [u * 124, 98, v * 132],
      [u * 148, 46 + 22 * Math.cos(i * 2.4), v * 154],
      34,
      24,
      1.0,
    );
  }
}

function foreheadBand(m) {
  const cloth = [
    [0.162, 0.141, 0.142],
    [0.17, 0.146, 0.147],
    [0.228, 0.147, 0.148],
    [0.242, 0.141, 0.143],
  ];
  m.loft(
    "Cloth",
    head,
    "#10162f",
    cloth.map(([y, w, d]) => [1.61 + y, w, d, 0, 0.001]),
    40,
  );
  // Sculpted back knot tying the two flowing headband tails cleanly onto the band.
  m.oval("Cloth", head, "#121730", [0, 1.804, -0.148], [0.032, 0.028, 0.022], 14);
  const pp = (x, y, lift = 0) => point([x, y + 22, 157 - 0.00365 * x * x + lift]);
  m.grid(
    "Cloth",
    4,
    18,
    (i, t) => {
      const x = (t - 0.5) * (i === 0 || i === 3 ? 165 : 177);
      return [pp(x, [150, 155, 208, 213][i]), ["#505479", "#a7c5e4", "#d5e5fa", "#ffffff"][i], head];
    },
    false,
  );
  for (const s of [-1, 1]) {
    for (const y of [161, 181, 201]) m.oval("Detail", head, ink, pp(76 * s, y, 2), [0.0033, 0.0033, 0.0033], 8);
    // Sideburn locks framing the face in front of the ears.
    lock(m, "#ffc40b", [s * 104, 198, 56], [s * 123, 156, 86], [s * 118, 98, 58], 24, 17, 0.25);
    lock(m, "#ffc40b", [s * 106, 186, 28], [s * 126, 154, 42], [s * 124, 118, 30], 22, 16, 0.25);
    m.tube(
      "Cloth",
      "scarf" + (s > 0 ? "L" : "R"),
      "#12152b",
      [
        [s * 0.012, 1.802, -0.152],
        [s * 0.056, 1.768, -0.215],
        [s * 0.105, 1.708, -0.285],
        [s * 0.148, 1.635 + s * 0.018, -0.355],
        [s * 0.178, 1.545 + s * 0.032, -0.418],
      ],
      [
        [0.022, 0.01],
        [0.028, 0.009],
        [0.026, 0.008],
        [0.023, 0.007],
        [0.016, 0.005],
      ],
      8,
    );
  }
  const line = [
    [-7, 180],
    [-2, 176],
    [4, 180],
    [2, 186],
    [-5, 189],
    [-11, 185],
    [-14, 178],
    [-23, 168],
    [-3, 168],
    [10, 171],
    [14, 183],
    [9, 193],
    [-1, 196],
    [12, 197],
    [21, 206],
  ];
  m.tube(
    "Detail",
    head,
    ink,
    line.map(([x, y]) => pp(x, y, 1.7)),
    0.0025,
    8,
  );
}

function spikes(m, ninja) {
  const dye = ninja ? "#ffcd08" : "#ff7611";
  const rand = (i) => 0.5 + 0.5 * Math.sin(i * 894.657);
  if (ninja) {
    // Upper ring flaring cleanly above Naruto's forehead protector all the way around.
    const n = 18;
    for (let i = 0; i < n; i++) {
      const a = (i * tau) / n,
        x = Math.sin(a),
        z = Math.cos(a);
      const len = 166 + 34 * rand(i);
      lock(
        m,
        dye,
        [x * 98, 224, z * 98],
        [x * 138, 268, z * 138],
        [x * len - 6, 256 + rand(i + 3) * 86, z * len],
        40,
        30,
      );
    }
    // Mid-crown spikes.
    for (let i = 0; i < 13; i++) {
      const a = (i * tau) / 13 + 0.14,
        x = Math.sin(a),
        z = Math.cos(a);
      lock(
        m,
        dye,
        [x * 52, 242, z * 52],
        [x * 86, 294, z * 84],
        [x * 132 - 10, 336 + rand(i) * 68, z * 132],
        42,
        32,
      );
    }
    lock(m, dye, [0, 234, 0], [0, 318, -4], [-22, 416, -16], 66);
    // Two full tiers of spiky hair below the headband covering the sides, back, and nape.
    for (let i = 0; i < 15; i++) {
      const a = 1.25 + (i * (tau - 2.5)) / 14,
        x = Math.sin(a),
        z = Math.cos(a);
      lock(
        m,
        dye,
        [x * 102, 168, z * 102],
        [x * 138, 140, z * 140],
        [x * (170 + 18 * rand(i)), 96 + rand(i + 2) * 52, z * (172 + 18 * rand(i))],
        36,
        28,
        0.7,
      );
    }
    for (let i = 0; i < 11; i++) {
      const a = 1.65 + (i * (tau - 3.3)) / 10,
        x = Math.sin(a),
        z = Math.cos(a);
      lock(
        m,
        dye,
        [x * 92, 128, z * 94],
        [x * 124, 92, z * 132],
        [x * (152 + 14 * rand(i + 5)), 44 + rand(i + 7) * 38, z * (162 + 16 * rand(i + 5))],
        35,
        26,
        0.6,
      );
    }
    foreheadBand(m);
    return;
  }

  // Ichigo: dense, layered, jagged orange spikes wrapping completely around crown, sides, and back.
  for (let i = 0; i < 20; i++) {
    const a = (i * tau) / 20,
      x = Math.sin(a),
      z = Math.cos(a);
    const len = 166 + 32 * rand(i);
    lock(
      m,
      dye,
      [x * 94, 212, z * 94],
      [x * 138, 258, z * 138],
      [x * len - 6, 232 + rand(i + 3) * 88, z * len],
      38,
      29,
    );
  }
  // Upper crown ring + central crest spikes.
  for (let i = 0; i < 14; i++) {
    const a = (i * tau) / 14 + 0.12,
      x = Math.sin(a),
      z = Math.cos(a);
    lock(
      m,
      dye,
      [x * 52, 240, z * 52],
      [x * 90, 294, z * 88],
      [x * 138 - 10, 298 + rand(i) * 68, z * 136],
      42,
      32,
    );
  }
  lock(m, dye, [0, 232, 0], [-6, 314, -4], [-24, 378, -18], 64);
  lock(m, dye, [18, 238, 12], [38, 304, 18], [58, 362, 10], 48);
  // Mid-back and side ring (sweeps boldly past the skull cap so no smooth dome shows).
  for (let i = 0; i < 19; i++) {
    const a = 0.96 + (i * (tau - 1.92)) / 18,
      x = Math.sin(a),
      z = Math.cos(a);
    const r = 176 + 24 * rand(i + 11);
    lock(
      m,
      dye,
      [x * 102, 198, z * 102],
      [x * 144, 182, z * 146],
      [x * r, 134 + rand(i + 4) * 68, z * r],
      40,
      30,
      0.85,
    );
  }
  // Lower-back ring.
  for (let i = 0; i < 15; i++) {
    const a = 1.32 + (i * (tau - 2.64)) / 14,
      x = Math.sin(a),
      z = Math.cos(a);
    const r = 166 + 20 * rand(i + 17);
    lock(
      m,
      dye,
      [x * 98, 156, z * 102],
      [x * 136, 130, z * 144],
      [x * r, 86 + rand(i + 9) * 44, z * r],
      38,
      28,
      0.7,
    );
  }
  // Nape ring for a sharp tapered silhouette from behind.
  for (let i = 0; i < 11; i++) {
    const a = 1.72 + (i * (tau - 3.44)) / 10,
      x = Math.sin(a),
      z = Math.cos(a);
    lock(
      m,
      dye,
      [x * 86, 118, z * 94],
      [x * 116, 86, z * 132],
      [x * (142 + 16 * rand(i + 21)), 42 + rand(i + 13) * 34, z * (158 + 14 * rand(i + 21))],
      35,
      25,
      0.55,
    );
  }
  // Sharp overlapping front bangs framing Ichigo's brow and temples.
  for (let i = -6; i <= 6; i++) {
    const a = i * 0.19;
    const u = Math.sin(a),
      v = Math.cos(a);
    const tipY = 136 + (Math.abs(i) % 2 === 0 ? 32 : 8) - (Math.abs(i) >= 5 ? 16 : 0);
    lock(
      m,
      dye,
      [u * 96, 242, v * 98],
      [u * 124 - 4, 206, v * 128 + 8],
      [u * 134 + (rand(i) - 0.5) * 18, tipY, v * 136 + 6],
      33,
      22,
      0.45,
    );
  }
  sideburns(m, dye, 214, 92, 31);
}

export function styleHair(m) {
  const dye = { Goku: black, Luffy: black, Naruto: "#ffc70a", Ichigo: "#ff6f0e" }[m.name];
  const ninja = m.name === "Naruto";
  // Skull-hugging inner cap: kept snug at the back so Naruto's headband and all
  // back spikes sit cleanly outside it, and centered forward enough to cover temples.
  m.oval(hair, head, dye, [0, 1.786, ninja ? -0.014 : -0.016], [0.128, 0.118, ninja ? 0.116 : 0.122], 24);
  m.oval(hair, head, dye, [0, 1.734, -0.042], [0.116, 0.082, 0.088], 20);
  m.oval(hair, head, dye, [0, 1.842, -0.004], [0.13, 0.082, 0.126], 22);
  if (m.name === "Goku") saiyan(m);
  else if (m.name === "Luffy") strawHat(m);
  else spikes(m, ninja);
}
