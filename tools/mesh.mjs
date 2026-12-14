import { writeFileSync } from "node:fs";

const add = (a, b) => a.map((x, i) => x + b[i]);
const sub = (a, b) => a.map((x, i) => x - b[i]);
const mul = (v, n) => v.map((x) => x * n);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (v) => mul(v, 1 / (Math.hypot(...v) || 1));
export const tau = 2 * Math.PI;
export const blend = (a, b, t) => ({ [a]: 1 - t, [b]: t });

const palette = new Map();
export function rgb(hex) {
  if (Array.isArray(hex)) return hex;
  if (!palette.has(hex)) {
    const n = parseInt(hex.replace("#", ""), 16);
    palette.set(
      hex,
      [16, 8, 0].map((shift) => {
        const s = ((n >> shift) & 255) / 255;
        return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      }),
    );
  }
  return palette.get(hex);
}
export const tint = (color, s) => mul(rgb(color), s);

// Model in a common 1.9-unit bind space. The game scales its IK targets by height.
export class Rig {
  constructor(fighter, width, hipWidth) {
    this.name = fighter.name;
    this.scale = fighter.height / 1.9;
    this.parts = new Map();
    this.bones = [];
    this.joints = {};
    this.origins = {};
    this.bone("hips", null, [0, 0.95, 0]);
    this.bone("chest", "hips", [0, 1.15, 0]);
    this.bone("spine", "hips", [0, 1.15, 0]);
    this.bone("neck", "chest", [0, 1.61, 0]);
    this.bone("head", "chest", [0, 1.61, 0]);
    for (const side of ["L", "R"]) {
      const s = side === "L" ? 1 : -1;
      const x = width * s,
        u = hipWidth * s;
      this.bone("clavicle" + side, "chest", [x, 1.47, 0]);
      this.bone("upperArm" + side, "chest", [x, 1.47, 0]);
      this.bone("elbow" + side, "upperArm" + side, [x + s * 0.005, 1.15, -0.01]);
      this.bone("forearm" + side, "upperArm" + side, [x + s * 0.005, 1.15, -0.01]);
      this.bone("hand" + side, "forearm" + side, [x + s * 0.011, 0.86, 0.01]);
      this.bone("hip" + side, "hips", [u, 0.94, 0]);
      this.bone("thigh" + side, "hips", [u, 0.94, 0]);
      this.bone("knee" + side, "thigh" + side, [u + 0.0055 * s, 0.53, 0.0045]);
      this.bone("shin" + side, "thigh" + side, [u + 0.0055 * s, 0.53, 0.0045]);
      this.bone("foot" + side, "shin" + side, [u, 0.1, 0]);
      this.bone("sash" + side, "hips", [0.018 * s, 1.08, 0.142]);
      this.bone("tail" + side, "hips", [0.09 * s, 1.04, -0.1]);
      this.bone("scarf" + side, "head", [0, 1.78, -0.12]);
    }
  }

  bone(name, parent, origin) {
    const translation = mul(sub(origin, this.origins[parent] || [0, 0, 0]), this.scale);
    const idx = this.bones.length;
    this.joints[name] = idx;
    this.origins[name] = origin;
    this.bones.push({ name, translation });
    if (parent) (this.bones[this.joints[parent]].children ??= []).push(idx);
  }

  part(id) {
    if (!this.parts.has(id))
      this.parts.set(id, {
        id,
        pos: [],
        joints: [],
        weights: [],
        color: [],
        faces: [],
        uv: [],
        morph: [],
      });
    return this.parts.get(id);
  }

  vertex(part, point, color, bone, uv, target) {
    const weights = typeof bone === "string" ? [[bone, 1]] : Object.entries(bone);
    for (let i = 0; i < 4; i++) {
      const [key, weight] = weights[i] || ["hips", 0];
      if (!(key in this.joints)) throw Error(`Missing joint ${key}`);
      part.joints.push(weight ? this.joints[key] : 0);
      part.weights.push(weight);
    }
    part.pos.push(...mul(point, this.scale));
    part.color.push(...rgb(color).map((v) => Math.max(0, Math.min(1, v))));
    if (uv) part.uv.push(...uv);
    if (target || part.id.includes(":")) part.morph.push(...mul(sub(target || point, point), this.scale));
  }

  grid(id, rows, steps, callback, closed = true) {
    const part = this.part(id),
      columns = steps + (closed ? 0 : 1);
    const start = part.pos.length / 3;
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < columns; j++) {
        this.vertex(part, ...callback(i, j / steps, j));
        if (i === rows - 1 || j >= steps) continue;
        const a = start + i * columns + j,
          b = start + i * columns + ((j + 1) % columns);
        part.faces.push(a, b, a + columns, b, b + columns, a + columns);
      }
    }
  }

  // Each cross-section is [height, half-width, half-depth, x, z, weights?, dye?].
  loft(id, bone, color, rings, steps = 24, options = {}) {
    const { arc, folds = 0, depth = 0.045, warp } = options;
    this.grid(
      id,
      rings.length,
      steps,
      (i, t) => {
        const [y, w, d, x = 0, z = 0, skin = bone, dye = color] = rings[i];
        const a = arc ? arc[0] + t * (arc[1] - arc[0]) : tau * t;
        const fold = folds ? Math.sin(folds * a + y * 4.1) + 0.44 * Math.sin(a * folds * 2 - y * 5) : 0;
        const r = 1 + depth * fold;
        const p = [x + w * r * Math.sin(a), y, z + d * r * Math.cos(a)];
        const c = folds ? tint(dye, 1 + 0.13 * fold) : dye;
        return warp ? warp(p, c, skin, a, i) : [p, c, skin];
      },
      !arc,
    );
  }

  oval(id, bone, color, [x, y, z], [w, h, d], steps = 14, warp) {
    const rows = Math.ceil(steps * 0.6);
    const rings = Array.from({ length: rows + 1 }, (_, i) => {
      const a = Math.PI * (i / rows - 0.5),
        r = Math.cos(a);
      return [y + h * Math.sin(a), w * r, d * r, x, z];
    });
    this.loft(id, bone, color, rings, steps, { warp });
  }

  // Parallel transport prevents the ribbon from flipping on vertical tangents.
  tube(id, bone, color, path, radii, steps = 10, options = {}) {
    let depth = options.front || [0, 0, 1];
    const axes = path.map((p, i) => {
      const dir = unit(sub(path[Math.min(path.length - 1, i + 1)], path[Math.max(i - 1, 0)]));
      let width = cross(dir, depth);
      if (Math.hypot(...width) < 1e-6) width = cross(dir, [0, 1, 0]);
      width = unit(width);
      depth = unit(cross(width, dir));
      return [width, depth];
    });
    this.grid(id, path.length, steps, (i, t) => {
      const rad = typeof radii === "number" ? radii : radii[i];
      const [w, d] = Array.isArray(rad) ? rad : [rad, rad];
      const [a, b] = axes[i];
      const point = add(path[i], add(mul(a, w * Math.sin(t * tau)), mul(b, d * Math.cos(t * tau))));
      return options.warp ? options.warp(point, color, bone, t * tau, i) : [point, color, bone];
    });
  }

  panel(id, bone, color, points) {
    const part = this.part(id),
      start = part.pos.length / 3;
    for (const flip of [false, true]) {
      for (const p of flip ? points.slice().reverse() : points) this.vertex(part, p, color, bone);
      const base = start + (flip ? points.length : 0);
      for (let i = 1; i < points.length - 1; i++) part.faces.push(base, base + i, base + i + 1);
    }
  }

  write(file, atlas, takeSource) {
    const nodes = this.bones.slice();
    const doc = {
      asset: { version: "2.0", generator: "Skybreak roster workshop" },
      scene: 0,
      scenes: [{ name: this.name, nodes: [0] }],
      nodes,
      meshes: [],
      materials: [],
      accessors: [],
      bufferViews: [],
      textures: [{ source: 0 }],
    };
    const bin = [];
    let size = 0;
    const block = (bytes) => {
      const i = doc.bufferViews.length,
        byteLength = bytes.byteLength;
      doc.bufferViews.push({ buffer: 0, byteOffset: size, byteLength });
      const pad = -byteLength & 3;
      bin.push(Buffer.from(bytes.buffer, bytes.byteOffset, byteLength), Buffer.alloc(pad));
      size += byteLength + pad;
      return i;
    };
    const accessor = (values, type, dims, bounds = false) => {
      const a = {
        type,
        count: values.length / dims,
        bufferView: block(values),
        componentType:
          values instanceof Uint8Array
            ? 5121
            : values instanceof Uint16Array
              ? 5123
              : values instanceof Uint32Array
                ? 5125
                : 5126,
      };
      if (bounds) {
        a.min = Array(dims).fill(Infinity);
        a.max = Array(dims).fill(-Infinity);
        values.forEach((v, i) => {
          a.min[i % dims] = Math.min(v, a.min[i % dims]);
          a.max[i % dims] = Math.max(v, a.max[i % dims]);
        });
      }
      doc.accessors.push(a);
      return doc.accessors.length - 1;
    };
    const transforms = this.bones.flatMap((bone) => {
      const [x, y, z] = mul(this.origins[bone.name], -this.scale);
      return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
    });
    doc.skins = [
      {
        joints: Object.values(this.joints),
        inverseBindMatrices: accessor(new Float32Array(transforms), "MAT4", 16),
      },
    ];
    doc.images = [{ mimeType: "image/png", bufferView: block(atlas) }];
    for (const part of this.parts.values()) {
      const [kind, morph, name = kind] = part.id.split(":");
      let material = doc.materials.findIndex((m) => m.name === kind);
      if (material < 0) {
        const pbr = { metallicFactor: 0, roughnessFactor: 0.8 };
        if (kind === "Portrait") pbr.baseColorTexture = { index: 0 };
        material = doc.materials.length;
        doc.materials.push({ name: kind, pbrMetallicRoughness: pbr });
      }
      const { pos, faces } = part;
      const norm = new Float32Array(pos.length);
      for (let i = 0; i < faces.length; i += 3) {
        const fi = faces.slice(i, i + 3);
        const [a, b, c] = fi.map((v) => pos.slice(3 * v, 3 * v + 3));
        const n = cross(sub(b, a), sub(c, a));
        for (const v of fi) for (let j = 0; j < 3; j++) norm[3 * v + j] += n[j];
      }
      for (let i = 0; i < norm.length; i += 3) {
        const n = unit(norm.slice(i, i + 3));
        norm.set(Math.hypot(...n) < 0.01 ? [0, 1, 0] : n, i);
      }
      const attributes = {
        POSITION: accessor(new Float32Array(pos), "VEC3", 3, true),
        NORMAL: accessor(norm, "VEC3", 3),
        COLOR_0: accessor(new Float32Array(part.color), "VEC3", 3),
        JOINTS_0: accessor(new Uint8Array(part.joints), "VEC4", 4),
        WEIGHTS_0: accessor(new Float32Array(part.weights), "VEC4", 4),
      };
      if (part.uv.length) attributes.TEXCOORD_0 = accessor(new Float32Array(part.uv), "VEC2", 2);
      const indices = pos.length / 3 < 65536 ? new Uint16Array(faces) : new Uint32Array(faces);
      const primitive = { attributes, material, indices: accessor(indices, "SCALAR", 1) };
      const mesh = { name, primitives: [primitive] };
      if (morph) {
        primitive.targets = [{ POSITION: accessor(new Float32Array(part.morph), "VEC3", 3, true) }];
        mesh.weights = [0];
        mesh.extras = { targetNames: [morph] };
      }
      doc.scenes[0].nodes.push(nodes.length);
      for (const index of [...Object.values(attributes), ...(primitive.targets || []).map((t) => t.POSITION)]) {
        doc.bufferViews[doc.accessors[index].bufferView].target = 34962;
      }
      doc.bufferViews[doc.accessors[primitive.indices].bufferView].target = 34963;
      nodes.push({ mesh: doc.meshes.length, name, skin: 0 });
      doc.meshes.push(mesh);
    }
    if (takeSource) this.retarget(takeSource, doc, accessor);
    doc.buffers = [{ byteLength: size }];
    const json = Buffer.from(JSON.stringify(doc));
    const padded = Buffer.concat([json, Buffer.alloc(-json.length & 3, 32)]);
    const header = (numbers) => Buffer.from(new Uint32Array(numbers).buffer);
    writeFileSync(
      file,
      Buffer.concat([
        header([0x46546c67, 2, 28 + padded.length + size, padded.length, 0x4e4f534a]),
        padded,
        header([size, 0x004e4942]),
        ...bin,
      ]),
    );
  }

  // Fit the installed game's motion tracks by joint name. No mesh, texture,
  // morph, or material from a previous fighter is used for the new character.
  retarget(source, doc, accessor) {
    const end = 20 + source.readUInt32LE(12);
    const original = JSON.parse(source.toString("utf8", 20, end));
    const map = new Map();
    const bone = original.nodes.find((n) => n.name === "hips");
    const ratio = (this.scale * 0.95) / bone.translation[1];
    function track(index) {
      if (map.has(index)) return map.get(index);
      const a = original.accessors[index],
        view = original.bufferViews[a.bufferView];
      const dim = { VEC3: 3, VEC4: 4, SCALAR: 1 }[a.type];
      if (a.componentType !== 5126 || !dim || view.byteStride) throw Error("Changed animation format");
      const start = end + 8 + (view.byteOffset || 0) + (a.byteOffset || 0);
      const data = Float32Array.from({ length: a.count * dim }, (_, i) => source.readFloatLE(start + i * 4));
      if (dim === 3) for (let i = 0; i < data.length; i++) data[i] *= ratio;
      const mapped = accessor(data, a.type, dim, dim === 1);
      map.set(index, mapped);
      return mapped;
    }
    doc.animations = original.animations.map((clip) => {
      const channels = [],
        samplers = [];
      for (const { sampler, target } of clip.channels) {
        const boneName = original.nodes[target.node].name;
        const node = this.joints[boneName],
          path = target.path;
        if (node === undefined || (path !== "rotation" && !(boneName === "hips" && path === "translation")))
          continue;
        const { input, output, interpolation } = clip.samplers[sampler];
        channels.push({ sampler: samplers.length, target: { node, path } });
        samplers.push({ input: track(input), output: track(output), interpolation });
      }
      return { name: this.name + "_" + clip.name.split("_").pop(), samplers, channels };
    });
  }
}
