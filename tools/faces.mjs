import { Resvg } from "@resvg/resvg-js";

const skin = { Goku: "#ffbf83", Luffy: "#ffb677", Naruto: "#ffce8d", Ichigo: "#ffbe85" };
const iris = { Goku: "#170f1a", Luffy: "#0e0a18", Naruto: "#069cff", Ichigo: "#a64314" };

function eyes(name, closed, focus, cell) {
  const luffy = name === "Luffy",
    goku = name === "Goku",
    ichigo = name === "Ichigo";
  const color = iris[name];
  const clipId = `lid-${cell}`;
  const lid = luffy
    ? "M178 173C178 136 236 124 239 164C241 201 177 203 178 173Z"
    : goku
      ? "M173 181L233 151Q235 175 224 183L179 186Z"
      : ichigo
        ? "M178 175L232 159L218 177L185 179Z"
        : "M172 174L235 154L227 177L185 183Z";
  const brow = luffy
    ? "M167 151Q211 111 237 134Q211 121 167 155Z"
    : goku
      ? "M164 173Q188 147 248 127L239 141L247 137L229 155L174 181L183 173L164 182Z"
      : ichigo
        ? "M171 164Q215 132 248 141Q213 140 171 168Z"
        : "M167 164Q215 125 244 138L226 139L207 148L222 139Z";
  const r = luffy ? 9.8 : goku ? 10.2 : ichigo ? 11.5 : 15;
  const y = luffy ? 168 : goku ? 174 : ichigo ? 166 : 167;
  const eye = `<path fill="#dc7942" d="M165 150L231 127L244 151L213 189L181 193L180 185L171 178Z"/>
    ${
      closed
        ? `<path d="M176 171Q198 184 239 162Q211 187 176 176ZM186 180L222 184L193 185Z"/>`
        : `
      <path d="${lid}" fill="#fff" stroke="#1a0c1b" stroke-width="3.5"/>
      <g clip-path="url(#${clipId})">
        <path fill="#b9bfd9" d="M164 175L234 139L252 163L222 159L168 181Z"/>
        <circle cx="203" cy="${y}" r="${r}" fill="${color}" stroke="#130c1d" stroke-width="3"/>
        <circle cx="203" cy="${y}" r="${r * 0.54}"/>
        <circle cx="198" cy="${y - 5}" r="3.3" fill="white"/>
        ${name === "Naruto" ? '<path fill="#9bffff" d="M194 174L205 177L213 172L210 178L201 181Z"/>' : ""}
      </g>
      <path d="M179 187L215 186L193 190L199 192Z"/>
      ${!luffy && !goku ? `<path d="M174 176Q204 153 239 152L232 157L237 158Q205 158 174 176Z"/>` : ""}`
    }
    <path d="${brow}" transform="translate(0 ${focus ? 5 : 0})" stroke="#1a0c1b" stroke-width="1.7"/>
    <path d="M164 164L178 143L166 158Z"/>
    ${name === "Naruto" ? '<path d="M210 201L268 173L259 184ZM212 211L265 201L260 209ZM209 220L250 230L254 239Z"/>' : ""}
    ${goku ? '<path d="M216 200L228 194L212 205ZM218 204L237 194L220 207ZM225 206L233 202L221 211Z" fill="#8d3827"/>' : ""}`;
  return `<defs><clipPath id="${clipId}"><path d="${lid}"/></clipPath></defs><g>${eye}</g><g transform="translate(320 0) scale(-1 1)">${eye}</g>`;
}

function smile(name, expression) {
  if (expression === 2 || expression === 3)
    return `
    <path fill="#531226" stroke="#230b13" stroke-width="3.4" d="M128 236Q160 213 192 236L178 268Q166 275 142 268Z"/>
    <path fill="#f1614a" d="M140 259Q155 246 180 260L177 266L144 266Z"/>
    <path fill="white" d="M132 236Q160 218 188 236L184 239H136Z"/>`;
  if (name === "Luffy" && expression !== 1)
    return `
    <path d="M98 212Q161 243 222 211Q201 264 160 267Q121 263 98 212Z" fill="#fffff8" stroke="#180c15" stroke-width="4"/>
    <path d="M101 216Q162 268 217 217Q160 275 101 216ZM143 242L146 250V242ZM181 241L180 250L185 240Z"/>`;
  if ((name === "Goku" && expression !== 1) || expression === 5)
    return `
    <path d="M121 233L137 239L163 238L203 227L198 233L164 243L136 242ZM144 254L162 249L177 252L158 253Z"/>`;
  return `<path d="M126 241L139 235L162 234L184 237L195 242L178 239L141 239ZM146 251L169 248L164 252Z"/>`;
}

// The native expression shader indexes a 3 by 2 sheet in pose order.
export function expressions(name) {
  const cells = Array.from(
    { length: 6 },
    (_, i) => `
    <g transform="translate(${320 * (i % 3)} ${320 * Math.floor(i / 3)})" fill="#100a1b">
      <path fill="${skin[name]}" d="M0 0h320v320H0z"/>
      <path fill="#ee894d" d="M0 0H320V215L269 205L270 147L247 103L215 101L198 71L150 115L135 91L85 134L46 116L49 189L0 207Z"/>
      <path fill="#ffdc9f" d="M127 176L160 154L192 178L166 206L162 176L156 198Z"/>
      <path fill="#ec8549" d="M159 183L172 205L156 217L146 208L155 204ZM0 205L65 218L125 297L189 285L263 222L265 192L320 184V320H0Z"/>
      <path fill="#fff0c7" d="M158 179L154 204L146 207L156 213L160 199Z"/>
      ${eyes(name, i === 3 || i === 4, i === 1 || i === 2, i)}
      <path d="M157 188L157 200L147 208L157 215L143 208ZM164 212L173 207L171 211Z"/>
      ${name === "Luffy" ? '<path fill="none" stroke="#492117" stroke-width="3" d="M212 203Q230 207 245 191M220 198L222 208M232 195L236 204"/>' : ""}
      ${smile(name, i)}
    </g>`,
  ).join("");
  return new Resvg(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1536" height="1024" viewBox="0 0 960 640">${cells}</svg>`,
  )
    .render()
    .asPng();
}

export function head(m) {
  const dye = skin[m.name];
  const profile = [
    [0, 0.011, 0.009, 0.082],
    [0.008, 0.033, 0.025, 0.078],
    [0.034, 0.07, 0.08, 0.031],
    [0.071, 0.098, 0.109, 0.011],
    [0.102, 0.114, 0.119, 0.009],
    [0.131, 0.119, 0.122, 0.008],
    [0.159, 0.123, 0.124, 0.008],
    [0.202, 0.123, 0.124, 0],
    [0.236, 0.112, 0.115, 0],
    [0.259, 0.096, 0.096, 0],
    [0.278, 0.055, 0.069, 0],
    [0.294, 0.002, 0.002, 0],
  ];
  m.loft(
    "Portrait",
    "head",
    dye,
    profile.map(([y, w, d, z]) => [1.61 + y, w, d, 0, z]),
    52,
    {
      warp([x, y, z], c, b, a) {
        const front = Math.cos(a) > 0;
        if (front) {
          z += 0.013 * Math.sin(a) ** 2 * Math.cos(a);
          z += 0.016 * Math.exp(-((x / 0.02) ** 2) - ((y - 1.706) / 0.024) ** 2);
        }
        const u = front ? x / 0.32 + 0.5 : x < 0 ? 0.01 : 0.99;
        return [[x, y, z], c, b, [u / 3, (1.91 - y) / 0.64]];
      },
    },
  );
  for (const s of [-1, 1]) {
    m.oval("Face", "head", dye, [s * 0.121, 1.715, 0.006], [0.025, 0.044, 0.018], 16);
    m.oval("Detail", "head", "#be4b28", [s * 0.125, 1.718, 0.021], [0.011, 0.027, 0.005]);
    m.tube(
      "Detail",
      "head",
      dye,
      [
        [0.124 * s, 1.69, 0.022],
        [0.122 * s, 1.71, 0.027],
        [0.133 * s, 1.72, 0.025],
      ],
      0.004,
      7,
    );
  }
}
