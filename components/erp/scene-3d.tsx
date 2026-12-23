"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { SVGLoader } from "three/addons/loaders/SVGLoader.js";
import { LOGO } from "@/components/erp/logo-paths";

const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Rendu commun : taille suivant le conteneur, pause hors écran, nettoyage complet. */
function useStage(mount: React.RefObject<HTMLDivElement | null>, build: (ctx: { scene: THREE.Scene; camera: THREE.PerspectiveCamera; renderer: THREE.WebGLRenderer; el: HTMLDivElement }) => (t: number, dt: number) => void, deps: unknown[] = []) {
  useEffect(() => {
    const el = mount.current;
    if (!el) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch {
      return; // Pas de WebGL : la page garde son fond statique.
    }
    // Téléphone ou écran tactile : densité plafonnée à 1,5 (près de deux fois moins de pixels
    // qu'à 2, écart invisible sur un petit écran), pour ménager le processeur graphique et la batterie.
    const handheld = window.matchMedia("(pointer: coarse), (max-width: 767px)").matches;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, handheld ? 1.5 : 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NeutralToneMapping;
    el.appendChild(renderer.domElement);
    renderer.domElement.style.display = "block";
    // Le canvas suit son conteneur sans jamais l'élargir : sinon, sur téléphone, une première
    // mesure trop large se fige (la grille grandit pour lui) et l'emblème sort de l'écran.
    renderer.domElement.style.maxWidth = "100%";
    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 200);
    const frame = build({ scene, camera, renderer, el });
    const resize = () => {
      const { clientWidth: w, clientHeight: h } = el;
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = `${w}px`;
      renderer.domElement.style.height = `${h}px`;
      camera.aspect = w / Math.max(h, 1);
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    let visible = true;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(el);
    const still = reduced();
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (!visible) return;
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      frame(still ? 2.2 : now / 1000, still ? 0 : dt);
      renderer.render(scene, camera);
    };
    if (still) { frame(2.2, 0); renderer.render(scene, camera); } else raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        const mat = m.material as THREE.Material | THREE.Material[] | undefined;
        (Array.isArray(mat) ? mat : mat ? [mat] : []).forEach((x) => x.dispose());
      });
      env.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

/** Symbole GNOSIS en relief, extrudé depuis son tracé vectoriel. */
function logoGroup() {
  const group = new THREE.Group();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${LOGO.mark.width} ${LOGO.mark.height}"><path fill="#01204f" fill-rule="evenodd" d="${LOGO.mark.navy}"/><path fill="#e9a93a" fill-rule="evenodd" d="${LOGO.mark.gold}"/></svg>`;
  const data = new SVGLoader().parse(svg);
  const navy = new THREE.MeshPhysicalMaterial({ color: "#0b3f8f", metalness: 0.35, roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.25 });
  const gold = new THREE.MeshPhysicalMaterial({ color: "#f0b043", metalness: 0.85, roughness: 0.28, clearcoat: 0.4 });
  data.paths.forEach((path, i) => {
    const shapes = SVGLoader.createShapes(path);
    const geometry = new THREE.ExtrudeGeometry(shapes, { depth: i === 0 ? 70 : 90, bevelEnabled: true, bevelThickness: 10, bevelSize: 6, bevelSegments: 3, curveSegments: 10 });
    const mesh = new THREE.Mesh(geometry, i === 0 ? navy : gold);
    mesh.position.z = i === 0 ? 0 : 10;
    group.add(mesh);
  });
  const box = new THREE.Box3().setFromObject(group);
  const center = box.getCenter(new THREE.Vector3());
  group.children.forEach((c) => c.position.sub(center));
  const holder = new THREE.Group();
  const scale = 3.4 / (box.max.x - box.min.x);
  group.scale.set(scale, -scale, scale);
  holder.add(group);
  return holder;
}

/** Couverture de la page d'accueil : le symbole flotte au-dessus d'un tissu kente en mouvement. */
export function Hero3D({ className }: { className?: string }) {
  const mount = useRef<HTMLDivElement>(null);
  useStage(mount, ({ scene, camera, el }) => {
    camera.position.set(0, 0.4, 9.5);
    scene.add(new THREE.AmbientLight("#ffffff", 0.5));
    const key = new THREE.DirectionalLight("#ffffff", 2.4);
    key.position.set(4, 6, 8);
    scene.add(key);
    const rim = new THREE.DirectionalLight("#f6bf4c", 1.6);
    rim.position.set(-6, -2, -4);
    scene.add(rim);

    const logo = logoGroup();
    logo.position.set(1.7, 0.35, 0);
    scene.add(logo);

    // Tissu : une nappe de blocs instanciés, colorés en bandes comme un kente.
    const cols = 64, rows = 20, size = 0.22;
    const palette = ["#01204f", "#0b4fa8", "#e9a93a", "#123a78", "#f6bf4c", "#0a2a63"].map((c) => new THREE.Color(c));
    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(size * 0.92, size * 0.92, size * 0.5), new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0.1 }), cols * rows);
    const band = (c: number, r: number) => {
      const block = Math.floor(c / 4) % 6;
      const weft = Math.floor(r / 3) % 3;
      if ((block + weft) % 5 === 0) return palette[2];
      if (block % 3 === 1 && r % 6 < 2) return palette[4];
      return palette[(block * 7 + weft) % 2 === 0 ? 0 : block % 2 ? 1 : 3];
    };
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) mesh.setColorAt(r * cols + c, band(c, r));
    mesh.position.set(0, -2.1, -1.2);
    mesh.rotation.x = -1.05;
    scene.add(mesh);

    const pointer = new THREE.Vector2();
    const onMove = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      pointer.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -(((e.clientY - rect.top) / rect.height) * 2 - 1));
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1), e = new THREE.Euler();
    let scroll = 0;
    const onScroll = () => (scroll = Math.min(window.scrollY / 700, 1));
    window.addEventListener("scroll", onScroll, { passive: true });

    // Écran étroit (téléphone) : l'emblème se centre et recule pour rester entier.
    const place = () => {
      const narrow = camera.aspect < 1.25;
      camera.position.set(0, narrow ? 0.7 : 0.4, narrow ? 12.5 / Math.max(camera.aspect, 0.72) : 9.5);
      camera.lookAt(0, narrow ? 0.15 : 0, 0);
      return narrow ? 0 : 1.7;
    };
    let lastAspect = 0;
    let logoX = 1.7;

    return (t) => {
      if (camera.aspect !== lastAspect) {
        lastAspect = camera.aspect;
        logoX = place();
        logo.position.x = logoX;
      }
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = (c - cols / 2) * size, y = (r - rows / 2) * size;
          const wave = Math.sin(c * 0.22 + t * 1.1) * 0.28 + Math.cos(r * 0.35 + t * 0.8 + c * 0.05) * 0.18;
          p.set(x, y, wave * (1 - scroll * 0.6));
          e.set(Math.cos(c * 0.22 + t * 1.1) * 0.35, 0, 0);
          q.setFromEuler(e);
          m.compose(p, q, s);
          mesh.setMatrixAt(r * cols + c, m);
        }
      }
      mesh.instanceMatrix.needsUpdate = true;
      logo.rotation.y += ((pointer.x * 0.45 + Math.sin(t * 0.5) * 0.18) - logo.rotation.y) * 0.06;
      logo.rotation.x += ((-pointer.y * 0.25) - logo.rotation.x) * 0.06;
      logo.position.y = 0.35 + Math.sin(t * 1.2) * 0.08 - scroll * 0.6;
    };
  });
  return <div ref={mount} className={className} aria-hidden />;
}

export type ClassBlock = { name: string; count: number; capacity: number; attendance: number | null; average: number | null; level: string };

/** Les classes en volumes : la hauteur donne l'effectif, la couleur l'assiduité. Survol : le détail. */
export function Classes3D({ classes, className }: { classes: ClassBlock[]; className?: string }) {
  const mount = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<{ c: ClassBlock; x: number; y: number } | null>(null);
  useStage(mount, ({ scene, camera, el }) => {
    const n = classes.length;
    const perRow = Math.ceil(Math.sqrt(n * 1.6));
    scene.environmentIntensity = 0.35;
    camera.position.set(0, 6.5, 11);
    camera.lookAt(0, 0.6, 0);
    scene.add(new THREE.AmbientLight("#ffffff", 0.7));
    const sun = new THREE.DirectionalLight("#ffffff", 2.2);
    sun.position.set(5, 10, 6);
    scene.add(sun);
    const ground = new THREE.Mesh(new THREE.CircleGeometry(8, 64), new THREE.MeshStandardMaterial({ color: "#0b4fa8", transparent: true, opacity: 0.07 }));
    ground.rotation.x = -Math.PI / 2;
    scene.add(ground);
    const max = Math.max(...classes.map((c) => c.count), 1);
    const low = new THREE.Color("#c2412d"), mid = new THREE.Color("#e9a93a"), high = new THREE.Color("#0b4fa8");
    const colorFor = (a: number | null) => {
      if (a == null) return new THREE.Color("#8a97ad");
      const v = Math.max(0, Math.min(1, (a - 85) / 13));
      return v < 0.5 ? low.clone().lerp(mid, v * 2) : mid.clone().lerp(high, (v - 0.5) * 2);
    };
    const group = new THREE.Group();
    const bars: THREE.Mesh[] = [];
    classes.forEach((c, i) => {
      const h = 0.3 + (c.count / max) * 3.2;
      const geometry = new THREE.BoxGeometry(0.9, 1, 0.9);
      geometry.translate(0, 0.5, 0);
      const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color: colorFor(c.attendance), roughness: 0.45, metalness: 0.05 }));
      const col = i % perRow, row = Math.floor(i / perRow);
      mesh.position.set((col - (perRow - 1) / 2) * 1.35, 0, (row - (Math.ceil(n / perRow) - 1) / 2) * 1.35);
      mesh.userData = { index: i, target: h, current: 0.01 };
      mesh.scale.y = 0.01;
      group.add(mesh);
      bars.push(mesh);
    });
    scene.add(group);
    const ray = new THREE.Raycaster();
    const pointer = new THREE.Vector2(9, 9);
    let drag = false, lastX = 0, spin = 0, hovered = -1;
    const onMove = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      pointer.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -(((e.clientY - rect.top) / rect.height) * 2 - 1));
      if (drag) { spin += (e.clientX - lastX) * 0.008; lastX = e.clientX; }
      ray.setFromCamera(pointer, camera);
      const hit = ray.intersectObjects(bars)[0];
      const idx = hit ? (hit.object.userData.index as number) : -1;
      if (idx !== hovered) {
        hovered = idx;
        bars.forEach((b, j) => ((b.material as THREE.MeshStandardMaterial).emissive = new THREE.Color(j === idx ? "#1d3d74" : "#000000")));
      }
      setHover(idx >= 0 ? { c: classes[idx], x: e.clientX - rect.left, y: e.clientY - rect.top } : null);
    };
    const onDown = (e: PointerEvent) => { drag = true; lastX = e.clientX; };
    const onUp = () => (drag = false);
    const onLeave = () => { setHover(null); hovered = -1; pointer.set(9, 9); };
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    el.addEventListener("pointerleave", onLeave);
    return (t, dt) => {
      bars.forEach((b, i) => {
        const d = b.userData as { target: number; current: number };
        const delay = Math.max(0, t - 0.4 - i * 0.04);
        d.current += (d.target - d.current) * Math.min(1, dt * 4 + (dt === 0 ? 1 : 0)) * (delay > 0 || dt === 0 ? 1 : 0);
        b.scale.y = Math.max(0.01, d.current);
      });
      if (!drag) spin += dt * 0.12;
      group.rotation.y = spin;
    };
  }, [JSON.stringify(classes)]);
  return (
    <div className={className} style={{ position: "relative" }}>
      <div ref={mount} className="h-full w-full cursor-grab active:cursor-grabbing" role="img" aria-label="Classes en trois dimensions : hauteur selon l'effectif, couleur selon le taux de présence" />
      {hover && (
        <div className="pointer-events-none absolute z-10 rounded-md border bg-popover px-3 py-2 text-sm shadow-lift" style={{ left: Math.min(hover.x + 14, 9999), top: hover.y + 14 }}>
          <p className="font-bold">{hover.c.name}</p>
          <p className="tabular-nums text-muted-foreground">{hover.c.count} étudiants sur {hover.c.capacity}</p>
          <p className="tabular-nums text-muted-foreground">Présence : {hover.c.attendance == null ? "pas d'appel" : `${hover.c.attendance} %`}</p>
          {hover.c.average != null && <p className="tabular-nums text-muted-foreground">Moyenne : {hover.c.average.toLocaleString("fr-FR")}</p>}
        </div>
      )}
    </div>
  );
}
