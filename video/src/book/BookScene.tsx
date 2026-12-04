import { useEffect, useRef } from "react";
import { continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import * as THREE from "three";
import { BOOK, H, W } from "../theme";
import { bendSheet, makeSheetGeometry } from "./sheet";

/** An image, or part of one, placed on a page. Coordinates are texture pixels, in reading orientation. */
export type Layer = { src: string; crop?: [number, number, number, number]; at?: [number, number, number, number] };
export type Face = Layer[];
export type BookState = {
  /** Turn progress per sheet, 0 (on the right) to 1 (on the left). */
  turns: number[];
  /** The page under everything on the left, each sheet's two faces, and the page under everything on the right. */
  baseLeft: Face;
  sheets: { front: Face; back: Face }[];
  baseRight: Face;
  /** Camera: the point it looks straight down at, and its height. REST_DIST shows one scene unit per pixel. */
  camera: { x: number; y: number; dist: number };
  /** Vertical offset of the whole book, for its entrance. */
  lift: number;
  /** Strength of the shading into the spine (0 when footage fills the frame). */
  gutter: number;
};

export const REST_DIST = 2400;
const PW = BOOK.pageW;
const PH = BOOK.pageH;
const TW = PW * BOOK.texScale;
const TH = PH * BOOK.texScale;
const CORNER = 26 * BOOK.texScale;
// Lambert shading divides by pi; these make a flat, unshadowed page come out at exactly its texture colour.
const LIGHT_DIR = new THREE.Vector3(-900, 520, 1500);
const AMBIENT = 0.52;
const cosFlat = LIGHT_DIR.z / LIGHT_DIR.length();

type Slot = { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; texture: THREE.CanvasTexture; signature: string };
type Rig = {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  book: THREE.Group;
  geometries: THREE.BufferGeometry[];
  slots: { baseLeft: Slot; baseRight: Slot; sheets: { front: Slot; back: Slot }[] };
};

const images = new Map<string, Promise<HTMLImageElement>>();
const loadImage = (src: string): Promise<HTMLImageElement> => {
  let hit = images.get(src);
  if (!hit) {
    hit = new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`could not load ${src}`));
      img.src = staticFile(src);
    });
    images.set(src, hit);
    // footage frames are used once; keep the cache from growing through a render
    if (images.size > 48) {
      for (const key of images.keys()) {
        if (!key.startsWith("book/")) {
          images.delete(key);
          break;
        }
      }
    }
  }
  return hit;
};

const makeSlot = (renderer: THREE.WebGLRenderer): Slot => {
  const canvas = document.createElement("canvas");
  canvas.width = TW;
  canvas.height = TH;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return { canvas, ctx: canvas.getContext("2d") as CanvasRenderingContext2D, texture, signature: "" };
};

/** Draw a page: its layers, the shading into the spine, and the rounded outer corners. */
const paint = async (slot: Slot, face: Face, opts: { mirror: boolean; spine: "left" | "right"; gutter: number }): Promise<void> => {
  const signature = JSON.stringify([face, opts]);
  if (signature === slot.signature) return;
  const loaded = await Promise.all(face.map((layer) => loadImage(layer.src)));
  const { ctx } = slot;
  ctx.globalCompositeOperation = "source-over";
  ctx.clearRect(0, 0, TW, TH);
  ctx.save();
  if (opts.mirror) {
    ctx.translate(TW, 0);
    ctx.scale(-1, 1);
  }
  face.forEach((layer, i) => {
    const img = loaded[i];
    const [sx, sy, sw, sh] = layer.crop ?? [0, 0, img.naturalWidth, img.naturalHeight];
    const [dx, dy, dw, dh] = layer.at ?? [0, 0, TW, TH];
    ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
  });
  ctx.restore();
  if (opts.gutter > 0) {
    const reach = TW * 0.2;
    const from = opts.spine === "left" ? 0 : TW;
    const to = opts.spine === "left" ? reach : TW - reach;
    const shade = ctx.createLinearGradient(from, 0, to, 0);
    shade.addColorStop(0, `rgba(0,0,0,${0.26 * opts.gutter})`);
    shade.addColorStop(0.35, `rgba(0,0,0,${0.07 * opts.gutter})`);
    shade.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = shade;
    ctx.fillRect(Math.min(from, to), 0, reach, TH);
  }
  ctx.globalCompositeOperation = "destination-in";
  ctx.beginPath();
  ctx.roundRect(0, 0, TW, TH, opts.spine === "left" ? [0, CORNER, CORNER, 0] : [CORNER, 0, 0, CORNER]);
  ctx.fillStyle = "#000";
  ctx.fill();
  slot.texture.needsUpdate = true;
  slot.signature = signature;
};

const build = (canvas: HTMLCanvasElement, sheetCount: number): Rig => {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(2);
  renderer.setSize(W, H, false);
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(1, W / H, 200, 8000);
  scene.add(new THREE.AmbientLight(0xffffff, AMBIENT * Math.PI));
  const sun = new THREE.DirectionalLight(0xffffff, ((1 - AMBIENT) / cosFlat) * Math.PI);
  sun.position.copy(LIGHT_DIR);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  sun.shadow.radius = 9;
  sun.shadow.bias = -0.0006;
  const cam = sun.shadow.camera;
  cam.left = -1500;
  cam.right = 1500;
  cam.top = 1300;
  cam.bottom = -1300;
  cam.near = 200;
  cam.far = 4000;
  scene.add(sun, sun.target);

  const book = new THREE.Group();
  scene.add(book);
  const page = (slot: Slot, side: THREE.Side) =>
    new THREE.MeshLambertMaterial({ map: slot.texture, side, alphaTest: 0.5, alphaToCoverage: true, shadowSide: THREE.DoubleSide });
  const add = (geometry: THREE.BufferGeometry, material: THREE.Material) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    book.add(mesh);
    return mesh;
  };

  const slots: Rig["slots"] = { baseLeft: makeSlot(renderer), baseRight: makeSlot(renderer), sheets: [] };
  const flat = new THREE.PlaneGeometry(PW, PH);
  add(flat, page(slots.baseLeft, THREE.FrontSide)).position.set(-PW / 2, 0, 0);
  add(flat, page(slots.baseRight, THREE.FrontSide)).position.set(PW / 2, 0, 0);
  const geometries: THREE.BufferGeometry[] = [];
  for (let i = 0; i < sheetCount; i++) {
    const geometry = makeSheetGeometry();
    const pair = { front: makeSlot(renderer), back: makeSlot(renderer) };
    add(geometry, page(pair.front, THREE.FrontSide));
    add(geometry, page(pair.back, THREE.BackSide));
    geometries.push(geometry);
    slots.sheets.push(pair);
  }

  // the rest of the book block under the open spread, and the table it lies on
  const bw = PW + 5;
  const bh = PH / 2 + 5;
  const br = CORNER / BOOK.texScale + 4;
  const outline = new THREE.Shape();
  outline.moveTo(-bw + br, -bh);
  outline.lineTo(bw - br, -bh);
  outline.quadraticCurveTo(bw, -bh, bw, -bh + br);
  outline.lineTo(bw, bh - br);
  outline.quadraticCurveTo(bw, bh, bw - br, bh);
  outline.lineTo(-bw + br, bh);
  outline.quadraticCurveTo(-bw, bh, -bw, bh - br);
  outline.lineTo(-bw, -bh + br);
  outline.quadraticCurveTo(-bw, -bh, -bw + br, -bh);
  const block = add(new THREE.ShapeGeometry(outline, 12), new THREE.MeshLambertMaterial({ color: 0xd9d6ce }));
  block.position.z = -4;
  const table = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), new THREE.ShadowMaterial({ opacity: 0.2 }));
  table.position.z = -8;
  table.receiveShadow = true;
  scene.add(table);
  return { renderer, scene, camera, book, geometries, slots };
};

export const BookScene = ({ state }: { state: BookState }) => {
  const frame = useCurrentFrame();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rig = useRef<Rig | null>(null);

  useEffect(() => {
    const handle = delayRender(`book frame ${frame}`);
    let live = true;
    const done = () => {
      if (live) continueRender(handle);
      live = false;
    };
    (async () => {
      if (!rig.current) rig.current = build(canvasRef.current as HTMLCanvasElement, state.sheets.length);
      const { renderer, scene, camera, book, geometries, slots } = rig.current;
      const g = Number(state.gutter.toFixed(2));
      await Promise.all([
        paint(slots.baseLeft, state.baseLeft, { mirror: false, spine: "right", gutter: g }),
        paint(slots.baseRight, state.baseRight, { mirror: false, spine: "left", gutter: g }),
        ...state.sheets.flatMap((sheet, i) => [
          paint(slots.sheets[i].front, sheet.front, { mirror: false, spine: "left", gutter: g }),
          paint(slots.sheets[i].back, sheet.back, { mirror: true, spine: "left", gutter: g }),
        ]),
      ]);
      if (!live) return;
      const n = geometries.length;
      // unturned, the first sheet is on top of the right-hand pile; turned, it is at the bottom of the left-hand one
      geometries.forEach((geometry, i) => bendSheet(geometry, state.turns[i], PW, PH, n - i, i + 1));
      book.position.y = state.lift;
      camera.fov = (2 * Math.atan(H / 2 / REST_DIST) * 180) / Math.PI;
      camera.position.set(state.camera.x, state.camera.y, state.camera.dist);
      camera.lookAt(state.camera.x, state.camera.y, 0);
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
      done();
    })().catch((err) => {
      console.error(err);
      throw err;
    });
    return done;
  }, [frame, state]);

  return <canvas ref={canvasRef} width={W * 2} height={H * 2} style={{ position: "absolute", inset: 0, width: W, height: H }} />;
};
