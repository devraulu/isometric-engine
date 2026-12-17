import { biomes, type Biome } from "./biomes.ts";
import { project } from "../engine/iso.ts";
import { tile, type Item } from "./world.ts";
type Pen = CanvasRenderingContext2D;
function polygon(c: Pen, color: string, ...p: number[]) {
  c.fillStyle = color;
  c.beginPath();
  for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
  c.closePath();
  c.fill();
}
function diamond(c: Pen, color: string, w: number, y = 0) {
  polygon(c, color, 0, y - w / 2, w, y, 0, y + w / 2, -w, y);
}
export function ground(name: Biome, cols = 5, rows = 5) {
  const biome = biomes[name];
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 320;
  const target = canvas.getContext("2d")!;
  const cell = document.createElement("canvas");
  cell.width = cell.height = tile;
  const c = cell.getContext("2d")!;
  for (let i = 0; i < cols; i++)
    for (let j = 0; j < rows; j++) {
      const [x, y] = project(i + 0.5, j + 0.5);
      c.setTransform(1, 0, 0, 1, 64, 96);
      c.clearRect(-64, -96, 128, 128);
      diamond(c, i * j ? biome.edge : biome.road, 65);
      if (i * j) diamond(c, biome.land, 63);
      else if (i + j) {
        const slope = i ? 0.5 : -0.5;
        c.transform(1, slope, -1, slope, 0, 0);
        c.fillStyle = "#f8d88c";
        c.fillRect(-32, -1, 64, 0.7);
        c.fillRect(-32, 1, 64, 0.7);
        c.fillStyle = "#ece9d9";
        if (i + j === 1 || i + j === 4)
          for (let k = -18; k <= 18; k += 5)
            c.fillRect(i + j === 1 ? -31 : 22, k, 9, 2.6);
        for (let k = -30; k < 32; k += 16)
          for (const s of [-1, 1]) c.fillRect(k, s * 11, 8, 0.8);
        for (const side of [-1, 1]) {
          c.fillStyle = "#bfc6bb";
          c.fillRect(-32, side * 26 - 6, 64, 12);
        }
      }
      target.drawImage(cell, 320 + x - 64, y - 96);
    }
  return canvas;
}
export function variant(p: Item) {
  return (Math.floor(p.x / 2) * 7 + Math.floor(p.y / 2) * 3) % 7;
}
export function sprite(p: Item, name: Biome) {
  const { kind, levels } = p,
    v = variant(p);
  const canvas = document.createElement("canvas");
  canvas.width = 432;
  canvas.height = (levels * 22 + 164) * 2;
  const c = canvas.getContext("2d")!;
  c.scale(2, 2);
  c.translate(108, canvas.height / 2 - 56);
  let seed = 42 + v * 157 + kind;
  function rand() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  function rect(color: string, x: number, y: number, w: number, h: number) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }
  function oval(color: string, x: number, y: number, w: number, h: number) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, w, h, 0, 0, 7);
    c.fill();
  }
  function slab(
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    top: string,
    left: string,
    right: string,
  ) {
    const b = y - z,
      t = b - h;
    polygon(c, left, x - r, b, x, b + r / 2, x, t + r / 2, x - r, t);
    polygon(c, right, x, b + r / 2, x + r, b, x + r, t, x, t + r / 2);
    polygon(c, top, x - r, t, x, t - r / 2, x + r, t, x, t + r / 2);
  }
  function tree(x: number, y: number, r: number) {
    oval("#1e352d55", x + r * 0.6, y, r * 1.3, r * 0.51);
    rect("#59493b", x - 1, y - r * 1.6, 2, r * 1.6);
    if (name === "Desert") {
      for (let i = 0; i < 9; i++) {
        const a = i * 0.7;
        polygon(
          c,
          i % 2 ? "#67834e" : "#87924a",
          x,
          y - r * 1.7,
          x + Math.cos(a) * r,
          y - r * 1.6 + Math.sin(a) * r * 0.6,
          x + Math.cos(a + 0.6) * r * 0.5,
          y - r * 2 + Math.sin(a) * r * 0.4,
        );
      }
      return;
    }
    const colors =
      name === "Alpine"
        ? ["#304d50", "#617976", "#9aafb0", "#e6eef0", "#fff"]
        : rand() > 0.5
          ? ["#294b36", "#406537", "#58823a", "#81a845", "#afc666"]
          : ["#214339", "#306045", "#498050", "#6b9b52", "#a8bd68"];
    for (let i = 0; i < 58; i++) {
      const a = rand() * 6.28,
        d = Math.sqrt(rand()) * 0.8,
        dx = d * Math.cos(a),
        dy = d * Math.sin(a);
      const shade = Math.max(
        0,
        Math.min(4, Math.floor(2 - (dx + dy) * 1.7 + rand())),
      );
      oval(
        colors[shade],
        x + r * dx,
        y - r * 1.7 + r * dy,
        r * (0.16 + rand() * 0.22),
        r * 0.29,
      );
    }
  }
  if (kind === 6) {
    tree(-13, 4, 11 + v);
    tree(10, 10, 9 + v);
    return canvas;
  }
  if (kind === 3) {
    diamond(c, biomes[name].park, 108);
    for (const s of [-1, 1]) {
      c.save();
      c.transform(1, s * 0.5, 0, 1, 0, 0);
      rect("#dfcfab", -53, -4, 106, 8);
      c.restore();
    }
    oval("#eae0c7", 0, 0, 21, 10);
    oval("#568889", 0, 0, 16, 8);
    oval("#8dd1d0", -1, -1, 14, 6);
    for (let i = 0; i < 17; i++) {
      const a = i * 2.4;
      oval(
        "#efffffbb",
        Math.sin(a) * i * 0.46,
        Math.cos(a) * i * 0.21 - 17 + i,
        i * 0.09 + 1,
        1.4,
      );
    }
    for (const [x, y] of [
      [-16, -31],
      [11, -28],
      [-53, -9],
      [52, -8],
      [-65, 5],
      [60, 9],
      [-21, 26],
      [6, 32],
    ])
      tree(x, y, 8 + rand() * 9);
    return canvas;
  }
  const office = kind === 1,
    factory = kind === 2;
  const width = factory ? 88 : office ? 61 + v * 4 : 68 + v * 3;
  const floors = factory ? levels : levels * (office ? 2 : 1);
  const pitch = factory ? 12 : office ? 10 : 14;
  const height = floors * pitch + 7;
  diamond(c, "#38443855", 105, 3);
  slab(0, 0, 0, 97, 2, "#c5c2ac", "#948d79", "#737975");
  polygon(c, "#26343f55", -width, 0, 0, 42, 34, 38, 104, 2, 64, -15);
  if (name !== "Temperate") {
    const alpine = name === "Alpine";
    const h = levels * 11 + 9;
    const r = factory ? 88 : office ? 82 : 69 + v * 2;
    const stucco = alpine
      ? "#f6e7cf"
      : ["#df9965", "#efbc83", "#cd8259"][v % 3];
    const wood = alpine ? "#693f2b" : "#82503b";
    slab(0, 0, 0, r, h, stucco, stucco, stucco);
    for (const side of [-1, 1]) {
      c.save();
      c.transform(side, -0.5, 0, 1, 0, r / 2);
      for (let j = 0; j < levels; j++) {
        const y = -h + j * 11;
        if (alpine) {
          if (j < 2) rect("#975c3a", 0, y, r, 11);
          rect(wood, 0, y, r, 1.5);
          for (let x = 5; x < r - 7; x += 13) {
            rect("#305556", x - 2, y + 2, 10, 7);
            rect("#ffefc4", x, y + 2, 6, 7);
            rect("#434b47", x + 1, y + 3, 4, 5);
            rect("#fce7ad", x + 2.5, y + 3, 1, 5);
          }
          if (j % 2 === 0) {
            rect(wood, 0, y + 8, r, 3);
            for (let k = 0; k < r; k += 3) rect("#d59965", k, y + 7, 1, 4);
          }
        } else {
          for (let x = 7; x < r - 3; x += 12) {
            oval("#884a37", x, y + 5, 3.5, 3.5);
            rect("#604331", x - 3.5, y + 5, 7, 4);
            rect("#3a7167", x - 2.5, y + 4, 5, 5);
            rect("#fac888", x - 4, y + 9, 8, 1);
          }
        }
      }
      rect(wood, r / 2 - 6, -10, 12, 10);
      if (office || factory) {
        rect(factory ? "#61625c" : "#176760", 3, -10, r - 6, 10);
        for (let u = 5; u < r - 4; u += 7) rect(stucco, u, -10, 1, 10);
        rect(factory ? "#946c45" : "#da6b39", 1, -13, r - 2, 4);
      }
      if (side === 1) rect("#38243244", 0, -h, r, h);
      c.restore();
    }
    if (alpine) {
      const w = r + 6,
        peak = factory ? 12 : 27;
      const y = -h;
      polygon(c, wood, -w, y, -w / 2, y - w / 4 - peak, 0, y + w / 2);
      polygon(
        c,
        "#b6c9d5",
        -w,
        y,
        0,
        y - w / 2,
        w / 2,
        y - w / 4 - peak,
        -w / 2,
        y - w / 4 - peak,
      );
      polygon(
        c,
        "#fffdf4",
        -w / 2,
        y - w / 4 - peak,
        w / 2,
        y - w / 4 - peak,
        w,
        y,
        0,
        y + w / 2,
      );
      polygon(c, "#734936", 0, y + w / 2, w, y, w, y + 4, 0, y + w / 2 + 4);
      rect("#aa7356", 13, y - peak - 21, 9, 25);
      rect("#68402e", 18, y - peak - 21, 4, 25);
      rect("#fffbf4", 12, y - peak - 22, 11, 3);
    } else {
      slab(0, 0, h, r, 4, "#f7cd9b", stucco, "#bc7858");
      slab(0, 0, h + 4, r - 6, 0, "#d69163", "", "");
      slab(0, 0, h + 4, r * 0.48, 0, "#85503b", "", "");
      slab(0, 0, h + 4, r * 0.34, 0, "#4b9387", "", "");
      for (const x of [-r * 0.54, r * 0.54]) {
        slab(x, -3, h + 4, 13, 10, "#f6ce93", "#dfa677", "#a96949");
        if (office) slab(x, -3, h + 14, 14, 3, "#43877e", "#29645b", "#1d534b");
      }
    }
    for (const x of [-62, 56, 17]) tree(x, 47 - Math.abs(x) / 2, 9);
    return canvas;
  }
  const brick = [
    "#c98262",
    "#dbb38a",
    "#e6d6ba",
    "#ae6149",
    "#d5936b",
    "#d4c3a4",
    "#bd7251",
  ][v];
  const wall = office ? "#acc7c9" : factory ? "#c4b69d" : brick;
  function tower(r: number, base: number, n: number) {
    const h = n * pitch + base;
    slab(0, 0, base, r, n * pitch, "#b1b4ac", wall, wall);
    for (const s of [-1, 1]) {
      c.save();
      c.transform(s, -0.5, 0, 1, 0, r / 2);
      rect("#36434a", 0, -base, r, base);
      for (let u = 2; u < r - 4; u += 6)
        rect("#87adb2", u, -base + 1, 4, base - 2);
      for (let j = 0; j < n; j++) {
        const y = -h + j * pitch;
        rect("#41343455", 0, y, r, 1.6);
        if (office) {
          rect("#274559", 0, y + 1, r, 8);
          for (let u = 1; u < r - 4; u += 5) {
            const hue = rand();
            rect(
              hue > 0.95 ? "#f5d58d" : hue > 0.7 ? "#78afb8" : "#548ea4",
              u,
              y + 1,
              4.5,
              7,
            );
            rect("#d6ffff55", u, y + 1, 4.5, 1 + rand() * 3);
          }
          rect("#d7e8e6", 0, y + 9, r, 1);
        } else {
          for (let u = 4; u < r - 6; u += 10) {
            rect("#f2dec2", u - 1, y + 2, 7, 10);
            rect("#3a4343", u, y + 2, 5, 8);
            rect(rand() > 0.82 ? "#ffdb8f" : "#72949b", u + 0.7, y + 3, 3.6, 6);
            rect("#384858", u, y + 5, 5, 1);
            rect("#fff6da", u - 1, y + 10, 7, 1);
            if (!factory && v % 2 === 0 && u % 30 === 4) {
              rect("#403b36aa", u - 2, y + 9, 10, 4);
              rect("#dbd8c9", u - 3, y + 8, 11, 2);
              for (let b = 0; b < 5; b++)
                rect("#414549", u - 2 + b * 2, y + 6, 0.6, 3);
            }
          }
        }
      }
      if (office)
        for (let u = 0; u < r; u += v % 2 ? 15 : 30)
          rect("#d2dbd5", u, -h, 2, h);
      rect("#faf2d9", 0, -h, r, 2);
      if (s === 1) rect("#17294155", 0, -h, r, h);
      rect("#19223740", 0, -h * 0.35, r, h * 0.35);
      c.restore();
    }
    slab(0, 0, h, r + 1, 2, "#eee5ce", "#ada998", "#898d84");
    slab(
      0,
      0,
      h + 2,
      r - 5,
      0,
      name === "Alpine" ? "#eef6f8" : "#83898a",
      "",
      "",
    );
  }
  tower(width, 7, floors);
  const setback = office && levels >= 3 ? 13 : 0;
  if (setback)
    slab(
      0,
      0,
      height + 2,
      width * (0.5 + v * 0.05),
      13,
      "#aab1ac",
      "#607d88",
      "#425b68",
    );
  const roof = height + 2 + setback;
  for (let i = 0; i < 12; i++) {
    const x = rand() * 58 - 29,
      y = rand() * 24 - 12;
    rect("#323d4933", x, y - roof, 7, 1);
  }
  slab(
    v % 2 ? -13 : 12,
    -8,
    roof,
    13 + v,
    6 + v,
    "#deddd1",
    "#bab8a6",
    "#717571",
  );
  for (let i = 0; i < 1 + (v % 3); i++) {
    const x = (v % 2 ? 1 : -1) * (6 + i * 11),
      y = 11 - i * 5;
    slab(x, y, roof, 9, 5, "#d6ddd7", "#b1b6b2", "#676f76");
    oval("#4b5760", x, y - roof - 5, 4.5, 2.2);
    oval("#94a1a4", x, y - roof - 5, 2, 1);
  }
  if (factory) {
    for (const x of [-42, -20]) {
      for (let j = 0; j < 7; j++)
        rect(j % 2 ? "#f0e1ca" : "#b65c48", x, -roof - j * 7 - 8, 10, 7);
      rect("#25263755", x + 6, -roof - 50, 4, 49);
      oval("#443f3c", x + 5, -roof - 50, 5, 2);
    }
  } else if (office) {
    rect("#46545b", -15, -roof - 33, 1.5, 25);
    rect("#e6e8ea", -16, -roof - 33, 1, 25);
  } else if (v % 2) {
    for (const x of [-28, -15]) rect("#453b35", x, -roof - 23, 2, 13);
    rect("#966746", -31, -roof - 33, 20, 15);
    rect("#573e35", -23, -roof - 33, 2, 15);
    polygon(c, "#514942", -33, -roof - 32, -21, -roof - 39, -9, -roof - 32);
  }
  for (const s of [-1, 1]) {
    c.save();
    c.transform(s, -0.5, 0, 1, 0, width / 2);
    rect("#2a3740", width * 0.4, -10, 16, 10);
    rect("#81adb2", width * 0.4 + 2, -8, 5, 8);
    rect("#81adb2", width * 0.4 + 9, -8, 5, 8);
    rect(office ? "#306579" : "#984635", width * 0.4 - 2, -12, 21, 4);
    c.restore();
  }
  for (const x of [-69, -16, 19, 67])
    tree(x, 47 - Math.abs(x) / 2, 6 + rand() * 5);
  return canvas;
}
export function person(c: Pen, phase: number, id: number, reverse = false) {
  c.scale((id % 2 ? 1 : -1) * (reverse ? -1 : 1) * 0.5, 0.5);
  function oval(color: string, x: number, y: number, w: number, h: number) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    c.fill();
  }
  oval("#36283550", 1, 0, 8, 3);
  const step = Math.sin(phase);
  for (const s of [-1, 1]) oval("#403647", s * (2 + step * 2), -3, 2.3, 4);
  c.translate(0, -Math.abs(step));
  const coat = ["#cf503e", "#ffc451", "#2f8583", "#664e87"][id % 4];
  for (const side of [-1, 1]) {
    oval(coat, side * (5 - step * 2), -11, 2, 5);
    oval("#c5926b", side * (5 - step * 3), -6, 1.6, 2);
  }
  oval("#413744", 0, -10, 6, 8);
  oval(coat, -1, -11, 5, 7);
  oval("#563839", 0, -19, 6, 6);
  oval(id % 3 ? "#ffca90" : "#bb7753", 0, -18, 5, 4);
  oval(id % 3 ? "#463127" : coat, -1, -23, 6, 4);
  if (id % 3 === 0) oval(coat, 3, -22, 6, 1.5);
  if (reverse) oval("#463127", 0, -19, 5, 4);
  else oval("#513629", 3, -18, 1, 1);
}
export function car(c: Pen, id: number, reverse = false, stopped = false) {
  c.scale(id % 2 ? 1 : -1, 1);
  if (id % 5 === 0) c.scale(1.17, 1.17);
  const paint = [
    "#e2e1d9",
    "#eebe35",
    "#526e8d",
    "#db6240",
    "#87a696",
    "#ebe6dd",
    "#2d3946",
  ][id % 7];
  polygon(c, "#1e273499", -15, -2, 7, 9, 16, 4, -6, -7);
  polygon(c, paint, -14, -8, -6, -12, 14, -2, 6, 2);
  polygon(c, paint, -14, -8, 6, 2, 6, 7, -14, -3);
  polygon(c, "#303744", 6, 2, 14, -2, 14, 3, 6, 7);
  polygon(c, "#263c4a", -10, -6, -3, -10, 7, -5, 4, 1);
  polygon(c, paint, -9, -10, -2, -14, 6, -10, -1, -6);
  polygon(c, "#8eb0be", -1, -6, 6, -10, 10, -5, 3, -2);
  polygon(c, "#314354", -10, -6, -9, -10, -1, -6, 2, -1);
  polygon(c, "#9abcc9", -8, -6, -8, -9, -5, -7, -5, -4);
  c.fillStyle = "#ecf6f9";
  c.fillRect(-4, -1, 2, 1);
  if (id % 7 === 1) {
    c.fillStyle = "#f5c851";
    c.fillRect(-4, -14, 5, 3);
  }
  for (const x of [-10, 2]) {
    c.fillStyle = "#172130";
    c.beginPath();
    c.arc(x, x * 0.5 + 2, 2.5, 0, 7);
    c.fill();
  }
  c.fillStyle = reverse ? (stopped ? "#ff2417" : "#ad392e") : "#fff3b3";
  c.fillRect(6, 2, 2, 2);
  c.fillRect(12, -1, 2, 2);
}
