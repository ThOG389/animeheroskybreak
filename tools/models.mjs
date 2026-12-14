import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { Resvg } from "@resvg/resvg-js";
import { Rig, blend, tau, tint } from "./mesh.mjs";
import { expressions, head } from "./faces.mjs";
import { styleHair } from "./hair.mjs";
import { roster } from "./roster.mjs";

const cloth = "Cloth",
  detail = "Detail",
  flesh = "Face";
const ink = "#101126",
  black = "#22243a",
  cream = "#fff9e1",
  orange = "#ff7404",
  blue = "#123383";
const yellow = "#ffcc0d",
  red = "#ec1324",
  tan = "#ffb873",
  bronze = "#c3552b";
const { sin, cos, sqrt } = Math;

function band(m, joint, color, x, y, z, w, d, h, material = cloth) {
  m.loft(
    material,
    joint,
    color,
    [
      [y - h * 0.5, w * 0.82, d * 0.82, x, z],
      [y - h * 0.44, w, d, x, z],
      [y + h * 0.4, w, d, x, z],
      [y + h * 0.5, w * 0.84, d * 0.84, x, z, joint, tint(color, 1.3)],
    ],
    24,
  );
}

function torso(m, color, shape, options = {}, material = cloth) {
  const rings = shape.map(([y, w, d, c]) => {
    const bone = y <= 1.06 ? "hips" : y < 1.21 ? blend("hips", "chest", (y - 1.06) / 0.15) : "chest";
    return [y, w, d, 0, 0, bone, c || color];
  });
  m.loft(material, "chest", color, rings, 40, options);
}

// The bands share a curved surface so the edge of the V stays continuous
// when the chest twists. Widths go from the center out to the seam.
function collar(m, color, rows) {
  for (const [a, b, dye] of [
    [-3, -2, ink],
    [-2, -1, color],
    [-1, 1, tan],
    [1, 2, color],
    [2, 3, ink],
  ]) {
    m.grid(
      detail,
      rows.length,
      12,
      (i, t) => {
        const [y, inner, outer, z, k] = rows[i];
        const extent = [0, inner, outer * 0.946, outer];
        const x = Math.sign(a) * extent[Math.abs(a)] * (1 - t) + Math.sign(b) * extent[Math.abs(b)] * t;
        return [[x, y, z - x * x * k], dye, "chest"];
      },
      false,
    );
  }
}

function kanji(m, origin, size, direction, yaw = 0, curve = null) {
  const [a, b, c] = origin;
  const cy = cos(yaw),
    sy = sin(yaw);
  const p = (x, y, lift) => {
    if (curve) return curve(direction * x * size, b + y * size, lift);
    const lx = direction * x * size;
    const lz = lift;
    return [a + lx * cy + lz * sy, b + y * size, c + direction * lz * cy - lx * sy];
  };
  // Build a curved multi-ring emblem patch so it sits flush against the gi.
  for (const [lift, r, dye] of [
    [0.004, 1, ink],
    [0.007, 0.88, cream],
  ]) {
    const radii = [r, r * 0.78, r * 0.52, r * 0.25, 0.001];
    m.grid(detail, radii.length, 32, (i, t) => {
      const ang = t * tau;
      const rad = radii[i];
      // Winding faces outward along +Z (direction=1) or -Z (direction=-1).
      const ux = rad * cos(ang);
      const uy = rad * sin(ang);
      return [p(ux, uy, lift), dye, "chest"];
    });
  }
  const strokes = [
    [
      [-0.5, 0.74],
      [-0.49, -0.7],
    ],
    [
      [-0.69, 0.36],
      [-0.81, -0.16],
    ],
    [
      [-0.31, 0.38],
      [-0.24, 0.12],
    ],
    [
      [-0.17, 0.54],
      [0.54, 0.54],
    ],
    [
      [0.14, 0.56],
      [0.03, -0.01],
    ],
    [
      [-0.12, 0.26],
      [0.46, 0.26],
      [0.42, 0],
    ],
    [
      [-0.22, -0.02],
      [0.77, -0.02],
    ],
    [
      [-0.11, -0.22],
      [-0.12, -0.67],
    ],
    [
      [-0.1, -0.25],
      [0.42, -0.25],
      [0.42, -0.61],
      [-0.09, -0.59],
    ],
  ];
  for (const line of strokes) {
    // Subdivide long strokes so they hug curved torso surfaces cleanly.
    const pts = [];
    for (let i = 0; i < line.length - 1; i++) {
      const [x0, y0] = line[i],
        [x1, y1] = line[i + 1];
      for (let s = 0; s < 3; s++) {
        const t = s / 3;
        pts.push(p(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, 0.01));
      }
    }
    const last = line[line.length - 1];
    pts.push(p(last[0], last[1], 0.01));
    m.tube(detail, "chest", ink, pts, size * 0.062, 6);
  }
}

function waist(m, color, tie, w = 0.179, d = 0.133) {
  band(m, "hips", color, 0, 1.081, 0, w, d, 0.087);
  for (const s of [-1, 1]) {
    m.loft(
      detail,
      "hips",
      tint(color, s > 0 ? 1.28 : 0.81),
      [
        [1.067, w + 0.003, d + 0.003],
        [1.09, w + 0.003, d + 0.003],
      ],
      30,
      {
        warp([x, y, z], c, b) {
          return [[x, y + s * (x * 0.113 + 0.004), z], c, b];
        },
      },
    );
    const x = tie + s * 0.016;
    m.tube(
      cloth,
      "sash" + (s < 0 ? "R" : "L"),
      color,
      [
        [x, 1.09, d - 0.001],
        [x + s * 0.015, 1.018, d + 0.041],
        [x + s * 0.026, 0.921, d + 0.055],
        [x + s * 0.051, 0.843 + s * 0.027, d + 0.075],
        [x + s * 0.04, 0.76 + s * 0.032, d + 0.101],
      ],
      [
        [0.02, 0.014],
        [0.034, 0.013],
        [0.029, 0.012],
        [0.028, 0.011],
        [0.032, 0.011],
      ],
      8,
    );
  }
  m.oval(cloth, "hips", color, [tie, 1.08, d + 0.009], [0.048, 0.047, 0.035]);
}

function gi(m) {
  torso(
    m,
    orange,
    [
      [1.041, 0.137, 0.12],
      [1.102, 0.164, 0.111],
      [1.123, 0.185, 0.134],
      [1.162, 0.187, 0.13],
      [1.22, 0.201, 0.137],
      [1.263, 0.211, 0.144],
      [1.356, 0.246, 0.158],
      [1.44, 0.269, 0.17],
      [1.5, 0.248, 0.149],
      [1.545, 0.202, 0.115],
      [1.564, 0.102, 0.078, blue],
      [1.564, 0, 0, blue],
    ],
    { folds: 8, depth: 0.016 },
  );
  collar(m, blue, [
    [1.226, 0, 0, 0.145, 1],
    [1.28, 0, 0.054, 0.154, 1.2],
    [1.35, 0, 0.107, 0.17, 1.22],
    [1.404, 0.058, 0.145, 0.181, 1.27],
    [1.44, 0.098, 0.164, 0.182, 1.29],
    [1.488, 0.112, 0.182, 0.166, 1.2],
    [1.526, 0.119, 0.167, 0.141, 1.48],
    [1.544, 0.107, 0.154, 0.13, 1.86],
    [1.561, 0.089, 0.12, 0.108, 2.18],
    [1.575, 0.088, 0.104, 0.078, 2.7],
  ]);
  for (const s of [-1, 1]) {
    m.tube(
      detail,
      "chest",
      bronze,
      [
        [s * 0.007, 1.385, 0.175],
        [s * 0.002, 1.411, 0.183],
        [s * 0.008, 1.445, 0.182],
        [s * 0.094, 1.466, 0.165],
      ],
      [0.001, 0.003, 0.005, 0.001],
    );
    m.tube(
      detail,
      "chest",
      bronze,
      [
        [s * 0.013, 1.45, 0.182],
        [s * 0.041, 1.489, 0.165],
        [s * 0.061, 1.53, 0.132],
        [s * 0.059, 1.559, 0.106],
      ],
      [0.001, 0.005, 0.007, 0.001],
    );
    m.tube(
      detail,
      "chest",
      "#b72b05",
      [
        [s * 0.186, 1.376, 0.121],
        [s * 0.095, 1.28, 0.14],
        [s * 0.031, 1.205, 0.15],
      ],
      [0.001, 0.012, 0.002],
    );
  }
  // Front-left chest badge angled slightly with the ribcage, back badge curved flush to the gi.
  const giDepth = (y) => {
    const pts = [
      [1.263, 0.211, 0.144],
      [1.356, 0.246, 0.158],
      [1.44, 0.269, 0.17],
      [1.5, 0.248, 0.149],
      [1.545, 0.204, 0.12],
    ];
    for (let i = 0; i < pts.length - 1; i++) {
      const [y0, w0, d0] = pts[i],
        [y1, w1, d1] = pts[i + 1];
      if (y <= y1 || i === pts.length - 2) {
        const t = Math.max(0, Math.min(1, (y - y0) / (y1 - y0)));
        return [w0 + (w1 - w0) * t, d0 + (d1 - d0) * t];
      }
    }
    return [0.25, 0.16];
  };
  kanji(m, [0.168, 1.368, 0.124], 0.048, 1, 0.44);
  kanji(m, [0, 1.398, -0.168], 0.104, -1, 0, (wx, wy, lift) => {
    const [w, d] = giDepth(wy);
    const nx = Math.min(0.85, Math.abs(wx) / w);
    const z = -d * 1.028 * sqrt(1 - nx * nx) - lift;
    return [wx, wy, z];
  });
  waist(m, blue, 0, 0.184, 0.138);
}

function jacket(m) {
  torso(
    m,
    tan,
    [
      [1.022, 0.135, 0.09],
      [1.143, 0.133, 0.101],
      [1.21, 0.14, 0.108],
      [1.31, 0.161, 0.117],
      [1.432, 0.21, 0.119],
      [1.505, 0.196, 0.101],
      [1.552, 0.118, 0.082],
      [1.572, 0.078, 0.072],
    ],
    {},
    flesh,
  );
  for (const s of [-1, 1]) {
    m.oval(flesh, "chest", tan, [s * 0.079, 1.397, 0.07], [0.108, 0.086, 0.068]);
    for (let i = 0; i < 3; i++)
      m.oval(flesh, "chest", tan, [s * 0.046, 1.287 - i * 0.061, 0.097 - i * 0.004], [0.043, 0.04, 0.023], 12);
    m.tube(
      detail,
      "chest",
      "#9c2d21",
      [
        [s * 0.076, 1.448, 0.129],
        [s * 0.036, 1.406, 0.141],
        [0, 1.372, 0.136],
        [-s * 0.038, 1.336, 0.13],
        [-s * 0.068, 1.302, 0.121],
      ],
      [0.002, 0.013, 0.016, 0.012, 0.002],
      7,
    );
  }
  torso(
    m,
    red,
    [
      [1.025, 0.232, 0.168, ink],
      [1.05, 0.226, 0.162],
      [1.123, 0.194, 0.145],
      [1.204, 0.164, 0.124],
      [1.32, 0.186, 0.14],
      [1.423, 0.225, 0.161],
      [1.505, 0.228, 0.14],
      [1.556, 0.128, 0.103],
    ],
    {
      arc: [0.72, tau - 0.72],
      folds: 6,
      depth: 0.032,
    },
  );
  for (const s of [-1, 1]) {
    const seam = [
      [0.143, 1.028, 0.115],
      [0.119, 1.123, 0.097],
      [0.101, 1.2, 0.086],
      [0.138, 1.351, 0.117],
      [0.153, 1.438, 0.128],
      [0.115, 1.51, 0.092],
      [0.084, 1.539, 0.074],
    ];
    m.tube(
      cloth,
      "chest",
      "#ac0b19",
      seam.map(([x, y, z]) => [s * x, y, z]),
      0.009,
    );
    m.panel(cloth, "chest", "#ff3022", [
      [s * 0.078, 1.529, 0.077],
      [s * 0.121, 1.401, 0.146],
      [s * 0.194, 1.485, 0.101],
      [s * 0.109, 1.604, 0.022],
    ]);
  }
  for (const [x, y, z] of [
    [-0.168, 1.415, 0.113],
    [-0.154, 1.356, 0.106],
    [-0.132, 1.294, 0.097],
    [-0.124, 1.23, 0.093],
    [-0.13, 1.167, 0.089],
  ]) {
    m.oval(detail, "chest", yellow, [x, y, z], [0.013, 0.016, 0.012], 12);
  }
  waist(m, "#ffcd04", 0.095, 0.156, 0.118);
}

function spiral(m, b, center, size, side = 0) {
  const p = (u, v, w) => [
    center[0] + size * (side ? w * side : u),
    center[1] + size * v,
    center[2] + size * (side ? u : -w),
  ];
  m.oval(detail, b, ink, p(0, 0, 0), [side ? 0.011 : size, size, side ? size : 0.022], 24);
  m.oval(
    detail,
    b,
    "#f53b22",
    p(0, 0, 0.133),
    [side ? 0.01 : size * 0.88, size * 0.88, side ? size * 0.88 : 0.018],
    24,
  );
  const line = [];
  for (let i = 0; i <= 64; i++) {
    const a = -i * 0.236 + 0.25,
      r = 0.07 + i * 0.011;
    line.push(p(r * cos(a), r * sin(a), 0.32));
  }
  m.tube(detail, b, ink, line, size * 0.059, 6, { front: side ? [1, 0, 0] : [0, 0, 1] });
}

function uniform(m) {
  torso(
    m,
    orange,
    [
      [0.974, 0.217, 0.141],
      [0.997, 0.217, 0.14],
      [1.026, 0.199, 0.129],
      [1.085, 0.19, 0.129],
      [1.14, 0.193, 0.129],
      [1.195, 0.192, 0.124],
      [1.27, 0.196, 0.131],
      [1.327, 0.216, 0.136],
    ],
    { folds: 8, depth: 0.022 },
  );
  torso(
    m,
    black,
    [
      [1.31, 0.201, 0.138],
      [1.323, 0.223, 0.145],
      [1.444, 0.246, 0.145],
      [1.49, 0.221, 0.13],
      [1.548, 0.144, 0.103],
      [1.564, 0.094, 0.086],
    ],
    { folds: 7, depth: 0.012 },
  );
  m.loft(
    cloth,
    "chest",
    black,
    [
      [1.5, 0.127, 0.111],
      [1.55, 0.122, 0.096],
      [1.626, 0.138, 0.12],
      [1.637, 0.124, 0.105],
      [1.631, 0.112, 0.094],
      [1.589, 0.104, 0.087],
    ],
    32,
  );
  for (const x of [-0.011, 0, 0.011]) {
    const seam = [
      [0.978, 0.145],
      [1.057, 0.135],
      [1.13, 0.136],
      [1.206, 0.134],
      [1.307, 0.142],
      [1.325, 0.155],
      [1.45, 0.153],
      [1.505, 0.13],
      [1.531, 0.117],
      [1.635, 0.124],
    ];
    m.tube(
      detail,
      "chest",
      x === 0 ? "#acb4c9" : ink,
      seam.map(([y, z]) => [x, y, z]),
      x === 0 ? 0.007 : 0.005,
      6,
      {
        warp(p, c, b) {
          return [p, c, p[1] < 1.063 ? "hips" : p[1] < 1.17 ? "spine" : b];
        },
      },
    );
  }
  band(m, "chest", "#d7e4ee", 0, 1.527, 0.13, 0.012, 0.005, 0.039, detail);
  band(m, "hips", ink, 0, 0.998, 0, 0.222, 0.147, 0.032);
  spiral(m, "chest", [0, 1.386, -0.142], 0.096);
}

function robe(m) {
  torso(
    m,
    black,
    [
      [0.954, 0.218, 0.142],
      [1.045, 0.178, 0.122],
      [1.08, 0.172, 0.118],
      [1.125, 0.176, 0.122],
      [1.165, 0.204, 0.145],
      [1.28, 0.217, 0.143],
      [1.394, 0.246, 0.147],
      [1.49, 0.253, 0.143],
      [1.535, 0.194, 0.108],
      [1.565, 0.108, 0.092],
    ],
    { folds: 9, depth: 0.026 },
  );
  collar(m, cream, [
    [1.219, 0, 0, 0.159, 1.25],
    [1.314, 0, 0.057, 0.161, 1.28],
    [1.387, 0.041, 0.091, 0.167, 1.23],
    [1.489, 0.093, 0.148, 0.157, 1.18],
    [1.53, 0.105, 0.136, 0.126, 1.74],
    [1.567, 0.081, 0.11, 0.097, 2.25],
  ]);
  m.tube(
    detail,
    "chest",
    ink,
    [
      [0.132, 1.511, 0.123],
      [0.037, 1.281, 0.164],
      [0, 1.219, 0.16],
      [-0.125, 1.119, 0.125],
    ],
    [0.004, 0.005, 0.006, 0.002],
  );
  waist(m, cream, -0.064, 0.196, 0.142);
  const p = (t, x, z = 0) => [0.492 * t + x, 1.44 + 0.833 * t - 0.59 * x - 0.106, -0.201 + z];
  const shape = [
    [-0.85, 0],
    [-0.435, -0.093],
    [0.248, -0.069],
    [0.26, -0.022],
    [0.26, 0.045],
    [-0.412, 0.072],
  ];
  m.panel(
    cloth,
    "chest",
    "#1a2030",
    shape.map(([t, x]) => p(t, x)),
  );
  for (const dz of [-0.004, 0.004]) {
    m.panel(detail, "chest", "#c8e4f3", [
      p(-0.85, 0, dz),
      p(-0.412, 0.072, dz),
      p(0.26, 0.045, dz),
      p(0.26, 0.022, dz),
      p(-0.435, 0.041, dz),
    ]);
  }
  m.tube(cloth, "chest", ink, [p(0.225, 0), p(0.62, 0)], 0.021, 12);
  for (let i = 0; i < 12; i++)
    m.tube(detail, "chest", cream, [p(0.262 + i * 0.03, 0), p(0.283 + i * 0.03, 0)], 0.023, 10);
  for (const s of [-1, 1])
    m.tube(
      cloth,
      "chest",
      ink,
      [p(-0.14, s * 0.062), p(0.245, s * 0.065), [0.217, 1.52, 0.067], [0.016, 1.213, 0.158]],
      [
        [0.025, 0.009],
        [0.025, 0.009],
        [0.032, 0.008],
        [0.018, 0.009],
      ],
      8,
    );
}

function arms(m, s, side) {
  const arm = "upperArm" + side,
    fore = "forearm" + side,
    hand = "hand" + side;
  const x = m.origins[arm][0],
    w = m.origins[hand][0];
  const goku = m.name === "Goku",
    pirate = m.name === "Luffy",
    ninja = m.name === "Naruto";
  const rows = (list) =>
    list.map(([y, r, d = r, c = undefined]) => [y, r, d, x + s * 0.012 * (1.46 - y), 0, arm, c]);
  if (goku || pirate) {
    const k = goku ? 1.24 : 0.89;
    m.loft(
      flesh,
      arm,
      tan,
      rows([
        [1.126, 0.045 * k],
        [1.152, 0.053 * k],
        [1.209, 0.06 * k],
        [1.263, 0.078 * k],
        [1.305, 0.079 * k],
        [1.363, 0.068 * k],
        [1.421, 0.075 * k],
        [1.48, 0.066 * k],
      ]),
    );
    m.loft(flesh, fore, tan, [
      [0.841, 0.039 * k, 0.034 * k, w, 0.01],
      [0.964, 0.051 * k, 0.049 * k, w, 0.005],
      [1.04, 0.068 * k, 0.059 * k, w, 0],
      [1.105, 0.061 * k, 0.059 * k, w, -0.004],
      [1.15, 0.052 * k, 0.054 * k, w, -0.011],
      [1.17, 0.03, 0.04, w, -0.01],
    ]);
    m.oval(flesh, "elbow" + side, tan, [x + s * 0.006, 1.15, -0.01], [0.051 * k, 0.06 * k, 0.052 * k]);
    if (goku) {
      m.oval(flesh, arm, tan, [x + s * 0.014, 1.332, 0.046], [0.082, 0.109, 0.062], 16);
      m.oval(flesh, fore, tan, [x + 0.015 * s, 1.057, 0.021], [0.073, 0.083, 0.059], 16);
      band(m, fore, blue, w, 0.9, 0.012, 0.066, 0.064, 0.111);
      band(m, fore, "#174caf", w, 0.939, 0.011, 0.068, 0.065, 0.012, detail);
      m.loft(
        cloth,
        arm,
        blue,
        rows([
          [1.332, 0.071],
          [1.355, 0.124],
          [1.42, 0.123],
          [1.511, 0.094],
        ]),
        28,
        { folds: 6 },
      );
      m.loft(
        cloth,
        arm,
        orange,
        rows([
          [1.374, 0.133],
          [1.445, 0.135],
          [1.506, 0.122],
          [1.558, 0.091],
          [1.582, 0.041],
          [1.573, 0.002],
        ]),
        34,
        { folds: 6 },
      );
    } else {
      m.loft(
        cloth,
        arm,
        red,
        rows([
          [1.168, 0.118],
          [1.199, 0.112],
          [1.248, 0.079],
          [1.399, 0.079],
          [1.486, 0.085],
          [1.524, 0.059],
          [1.543, 0],
        ]),
        28,
        { folds: 6 },
      );
      band(m, arm, "#b90b20", x, 1.175, 0, 0.123, 0.123, 0.024);
    }
  } else {
    const top = ninja
      ? [
          [1.119, 0.079],
          [1.183, 0.086],
          [1.227, 0.077],
          [1.38, 0.098],
          [1.474, 0.1],
          [1.542, 0.078],
          [1.571, 0.001],
        ]
      : [
          [1.121, 0.16],
          [1.176, 0.154],
          [1.372, 0.127],
          [1.46, 0.123],
          [1.528, 0.092],
          [1.568, 0.001],
        ];
    const low = ninja
      ? [
          [0.856, 0.064, 0.064, w, 0.01],
          [0.94, 0.065, 0.064, w, 0.01],
          [1.035, 0.071, 0.067, w],
          [1.069, 0.086, 0.073, w],
          [1.104, 0.082, 0.081, w],
          [1.152, 0.079, 0.079, w],
          [1.171, 0.075, 0.075, w],
        ]
      : [
          [0.871, 0.138, 0.142, w],
          [0.92, 0.152, 0.15, w],
          [1.054, 0.152, 0.146, w],
          [1.17, 0.14, 0.134, w],
        ];
    m.loft(cloth, arm, black, rows(top), 32, { folds: 7, depth: 0.055 });
    m.loft(cloth, fore, black, low, 32, { folds: 7, depth: 0.052 });
    m.oval(cloth, "elbow" + side, black, [x, 1.143, -0.01], ninja ? [0.077, 0.087, 0.08] : [0.138, 0.126, 0.126]);
    if (ninja) {
      band(m, fore, ink, w, 0.874, 0.006, 0.068, 0.069, 0.058);
      if (s === -1) band(m, arm, cream, x, 1.36, 0, 0.112, 0.112, 0.068);
      else spiral(m, arm, [x + s * 0.102, 1.397, 0], 0.067, s);
    } else {
      m.loft(cloth, fore, ink, [
        [0.935, 0.048, 0.046, w],
        [0.871, 0.136, 0.14, w],
      ]);
      band(m, fore, cream, w, 0.884, 0.004, 0.072, 0.071, 0.062);
    }
  }
  const k = goku ? 1.18 : 1;
  // Distinct from the handL/handR bone names while keeping the handL/handR prefix for Palm morph lookup.
  const group = cloth + ":Palm:" + hand + " Mesh";
  m.oval(group, hand, tan, [w, 0.811, 0.014], [0.049 * k, 0.077 * k, 0.057 * k], 16);
  for (let j = 0; j < 4; j++) {
    const z = 0.062 - 0.03 * j;
    m.oval(
      group,
      hand,
      tan,
      [w - s * 0.013, 0.76 + 0.003 * j, z],
      [0.04 * k, 0.036, 0.018 * k],
      12,
      (p, c, b) => [
        p,
        c,
        b,
        undefined,
        [w + (p[0] - w) * 0.44, p[1] - 0.036 - (0.76 - p[1]) * 0.78, p[2] + (z - 0.019) * (0.8 - p[1]) * 4],
      ],
    );
    m.oval(detail, hand, tan, [w + s * 0.023, 0.79, z], [0.026, 0.035, 0.019], 10);
  }
  m.tube(
    group,
    hand,
    tan,
    [
      [w - s * 0.006, 0.833, 0.054],
      [w - s * 0.04, 0.808, 0.063],
      [w - s * 0.055, 0.777, 0.041],
      [w - s * 0.054, 0.766, 0.019],
    ],
    [0.027, 0.026, 0.021, 0.008],
    12,
    { warp: (p, c, b, a, i) => [p, c, b, undefined, [p[0] + s * i * 0.01, p[1] + 0.003 * i, p[2] + i * 0.025]] },
  );
}

function feet(m, x, side) {
  const foot = "foot" + side,
    shin = "shin" + side;
  if (m.name === "Goku") {
    m.loft(cloth, shin, blue, [
      [0.08, 0.068, 0.064, x],
      [0.163, 0.067, 0.069, x],
      [0.212, 0.081, 0.079, x],
      [0.319, 0.085, 0.086, x],
    ]);
    band(m, shin, yellow, x, 0.202, 0, 0.083, 0.081, 0.019, detail);
    for (const direction of [-1, 1])
      m.tube(
        detail,
        shin,
        yellow,
        [
          [x, 0.115, direction * 0.063],
          [x, 0.222, direction * 0.08],
          [x, 0.302, direction * 0.086],
        ],
        0.006,
      );
    m.loft(cloth, foot, blue, [
      [0.014, 0.079, 0.151, x, 0.069],
      [0.052, 0.084, 0.15, x, 0.065],
      [0.083, 0.077, 0.137, x, 0.059],
      [0.125, 0.07, 0.09, x, 0.019],
      [0.168, 0.066, 0.066, x],
    ]);
    band(m, foot, yellow, x, 0.015, 0.067, 0.084, 0.157, 0.03);
    m.tube(
      detail,
      foot,
      yellow,
      [
        [x, 0.154, 0.071],
        [x, 0.116, 0.137],
        [x, 0.065, 0.211],
        [x, 0.026, 0.219],
      ],
      0.006,
    );
  } else if (m.name === "Ichigo") {
    band(m, shin, cream, x, 0.152, 0, 0.061, 0.059, 0.166);
    m.oval(cloth, foot, cream, [x, 0.071, 0.048], [0.067, 0.062, 0.146], 18);
    band(m, foot, "#bc793c", x, 0.023, 0.054, 0.076, 0.154, 0.041);
    for (const q of [-1, 1])
      m.tube(
        detail,
        foot,
        ink,
        [
          [x, 0.078, 0.185],
          [x + q * 0.05, 0.12, 0.116],
          [x + q * 0.071, 0.044, 0.038],
        ],
        0.011,
      );
  } else {
    const ninja = m.name === "Naruto";
    const dye = ninja ? ink : "#a05d27";
    band(m, foot, dye, x, 0.019, 0.057, 0.074, 0.149, 0.039);
    m.oval(flesh, foot, tan, [x, 0.069, 0.053], [0.061, 0.047, 0.118], 18);
    for (let j = 0; j < 5; j++)
      m.oval(detail, foot, tan, [x + (j - 2) * 0.024, 0.057, 0.167 - j * 0.003], [0.014, 0.02, 0.023], 10);
    if (ninja) {
      band(m, shin, ink, x, 0.155, 0, 0.059, 0.062, 0.16);
      m.oval(cloth, foot, ink, [x, 0.084, 0.035], [0.072, 0.068, 0.114], 16);
    } else
      for (const q of [-1, 1])
        m.tube(
          detail,
          foot,
          ink,
          [
            [x, 0.081, 0.161],
            [x + q * 0.041, 0.117, 0.087],
            [x + q * 0.065, 0.027, 0.018],
          ],
          0.01,
        );
  }
}

function legs(m, s, side) {
  const thigh = "thigh" + side,
    shin = "shin" + side,
    knee = "knee" + side,
    x = m.origins[thigh][0];
  const boy = m.name === "Luffy",
    robe = m.name === "Ichigo",
    ninja = m.name === "Naruto";
  const dye = boy ? "#2368b7" : robe ? black : orange;
  const profile = robe
    ? [
        [0.107, 0.112, 0.12],
        [0.147, 0.14, 0.158],
        [0.332, 0.147, 0.168],
        [0.537, 0.153, 0.166],
        [0.718, 0.153, 0.163],
        [0.878, 0.14, 0.148],
        [1.08, 0.112, 0.12],
      ]
    : boy
      ? [
          [0.432, 0.098, 0.116],
          [0.536, 0.125, 0.115],
          [0.618, 0.125, 0.117],
          [0.799, 0.116, 0.121],
          [0.918, 0.113, 0.12],
          [1.013, 0.103, 0.112],
        ]
      : ninja
        ? [
            [0.238, 0.069, 0.074],
            [0.27, 0.083, 0.093],
            [0.311, 0.092, 0.095],
            [0.38, 0.082, 0.096],
            [0.477, 0.099, 0.102],
            [0.529, 0.093, 0.109],
            [0.56, 0.104, 0.111],
            [0.607, 0.11, 0.113],
            [0.795, 0.113, 0.12],
            [0.92, 0.118, 0.127],
            [1.015, 0.11, 0.108],
          ]
        : [
            [0.273, 0.087, 0.081],
            [0.3, 0.122, 0.125],
            [0.33, 0.139, 0.137],
            [0.359, 0.128, 0.144],
            [0.428, 0.148, 0.157],
            [0.513, 0.136, 0.143],
            [0.554, 0.14, 0.155],
            [0.682, 0.141, 0.153],
            [0.819, 0.138, 0.146],
            [0.926, 0.134, 0.147],
            [1.046, 0.122, 0.111],
          ];
  const rings = profile.map(([y, w, d]) => {
    const joint =
      y > 0.963
        ? blend(thigh, "hips", Math.min(1, (y - 0.963) / 0.078))
        : y > 0.604
          ? thigh
          : y > 0.53
            ? blend(knee, thigh, (y - 0.53) / 0.074)
            : y > 0.448
              ? blend(shin, knee, (y - 0.448) / 0.082)
              : shin;
    return [y, w, d, x + (robe && y < 0.53 ? s * 0.018 : 0), 0, joint];
  });
  m.loft(cloth, thigh, dye, rings, 32, { folds: robe ? 10 : 7, depth: robe ? 0.09 : 0.046 });
  if (boy) {
    m.loft(flesh, shin, tan, [
      [0.084, 0.037, 0.043, x],
      [0.158, 0.041, 0.044, x],
      [0.314, 0.068, 0.069, x],
      [0.394, 0.07, 0.074, x],
      [0.477, 0.062, 0.067, x],
    ]);
    band(m, shin, cream, x, 0.467, 0, 0.122, 0.127, 0.081);
  }
  if (ninja) {
    band(m, shin, ink, x, 0.239, 0, 0.074, 0.078, 0.047);
    if (s < 0) {
      band(m, thigh, cream, x, 0.748, 0, 0.121, 0.128, 0.095);
      m.oval(cloth, thigh, black, [x - 0.117, 0.737, -0.014], [0.052, 0.106, 0.079]);
    }
  }
  feet(m, x, side);
}

function create(fighter, source) {
  const [w, d] = { Goku: [0.251, 0.115], Luffy: [0.218, 0.099], Naruto: [0.232, 0.097], Ichigo: [0.237, 0.103] }[
    fighter.name
  ];
  const m = new Rig(fighter, w, d);
  const skin = fighter.name === "Goku" ? tan : "#ffbf7d";
  const goku = fighter.name === "Goku";
  m.loft(flesh, "neck", skin, [
    [1.421, 0.092, 0.084],
    [1.536, goku ? 0.101 : 0.084, 0.084],
    [1.603, goku ? 0.087 : 0.07, 0.073],
    [1.699, 0.066, 0.07],
  ]);
  m.oval(
    cloth,
    "hips",
    fighter.name === "Ichigo" ? black : fighter.name === "Luffy" ? "#2368b7" : orange,
    [0, 0.974, 0],
    [0.201, 0.138, 0.13],
    22,
  );
  ({ Goku: gi, Luffy: jacket, Naruto: uniform, Ichigo: robe })[fighter.name](m);
  head(m);
  styleHair(m);
  for (const [sign, side] of [
    [1, "L"],
    [-1, "R"],
  ]) {
    arms(m, sign, side);
    legs(m, sign, side);
  }
  const name = fighter.name.toLowerCase();
  m.write(`public/fighters/${name}.glb`, expressions(fighter.name), source);
  const [x, y, width] = fighter.portrait;
  const art = readFileSync(`public/images/${name}.svg`, "utf8").replace(
    "0 0 1200 1080",
    `${x} ${y} ${width} ${width}`,
  );
  const thumbnail = new Resvg(art, { fitTo: { mode: "width", value: 384 } }).render();
  writeFileSync(`public/fighters/${name}.png`, thumbnail.asPng());
}

export function buildFighters(upstream) {
  mkdirSync("public/fighters", { recursive: true });
  for (const [slot, fighter] of Object.entries(roster)) {
    const source = upstream ? readFileSync(path.join(upstream, "assets", slot + ".glb")) : null;
    create(fighter, source);
  }
}
