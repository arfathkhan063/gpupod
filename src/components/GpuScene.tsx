"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import gsap from "gsap";
import { gpu } from "./gpu-state";

const L = 3.2; // card length
const H = 1.2; // card height

function rounded(w: number, h: number, r: number) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

function pixelFont() {
  return getComputedStyle(document.documentElement).getPropertyValue("--font-geist-pixel-square").trim() || "monospace";
}

function canvasTex(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  draw(cv.getContext("2d")!);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function buildGpu() {
  const g = new THREE.Group();
  const alu = new THREE.MeshPhysicalMaterial({ color: "#d7d6d2", metalness: 1, roughness: 0.3, clearcoat: 0.4, clearcoatRoughness: 0.25 });
  const graphite = new THREE.MeshStandardMaterial({ color: "#1c1c1e", metalness: 0.75, roughness: 0.42 });
  const black = new THREE.MeshStandardMaterial({ color: "#121214", metalness: 0.2, roughness: 0.6 });
  const fin = new THREE.MeshStandardMaterial({ color: "#bfc1c4", metalness: 1, roughness: 0.38 });
  const copper = new THREE.MeshStandardMaterial({ color: "#c27a4a", metalness: 1, roughness: 0.28 });
  const gold = new THREE.MeshStandardMaterial({ color: "#d9ad55", metalness: 1, roughness: 0.22 });
  const steel = new THREE.MeshStandardMaterial({ color: "#a9abad", metalness: 1, roughness: 0.25 });

  // Outer frame: rounded ring, full depth
  const frameShape = rounded(L, H, 0.14);
  frameShape.holes.push(rounded(L - 0.07, H - 0.07, 0.11) as unknown as THREE.Path);
  const frame = new THREE.Mesh(
    new THREE.ExtrudeGeometry(frameShape, { depth: 0.38, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 3, curveSegments: 24 }),
    alu,
  );
  frame.position.z = -0.2;
  g.add(frame);

  // Front plate with three fan openings
  const fx = [-1.03, 0, 1.03], fr = 0.44;
  const plateShape = rounded(L - 0.07, H - 0.07, 0.11);
  for (const x of fx) {
    const p = new THREE.Path();
    p.absarc(x, 0, fr, 0, Math.PI * 2, true);
    plateShape.holes.push(p);
  }
  const plate = new THREE.Mesh(
    new THREE.ExtrudeGeometry(plateShape, { depth: 0.045, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2, curveSegments: 64 }),
    alu,
  );
  plate.position.z = 0.13;
  g.add(plate);

  // Grooves between fans
  for (const x of [-0.515, 0.515]) {
    for (const y of [-0.42, 0.42]) {
      const gr = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.16, 0.01), graphite);
      gr.position.set(x, y, 0.186);
      g.add(gr);
    }
  }

  // Heatsink fins (instanced) and heat pipes, seen through the fans
  const finCount = 104;
  const fins = new THREE.InstancedMesh(new THREE.BoxGeometry(0.007, H - 0.14, 0.27), fin, finCount);
  const m = new THREE.Matrix4();
  for (let i = 0; i < finCount; i++) {
    m.makeTranslation(-L / 2 + 0.08 + (i * (L - 0.16)) / (finCount - 1), 0, -0.02);
    fins.setMatrixAt(i, m);
  }
  g.add(fins);
  for (const y of [-0.33, -0.11, 0.11, 0.33]) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, L - 0.2, 20), copper);
    pipe.rotation.z = Math.PI / 2;
    pipe.position.set(0, y, 0.02);
    g.add(pipe);
  }

  // Fans
  const blade = new THREE.Shape();
  blade.moveTo(0.1, -0.035);
  blade.quadraticCurveTo(0.26, -0.1, 0.41, -0.03);
  blade.quadraticCurveTo(0.43, 0.06, 0.37, 0.11);
  blade.quadraticCurveTo(0.23, 0.06, 0.1, 0.035);
  const bladeGeo = new THREE.ExtrudeGeometry(blade, { depth: 0.01, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 1, curveSegments: 12 });
  const fans: THREE.Group[] = [];
  fx.forEach((x, k) => {
    const well = new THREE.Mesh(new THREE.CylinderGeometry(fr + 0.004, fr + 0.004, 0.2, 64, 1, true), black);
    well.material = new THREE.MeshStandardMaterial({ color: "#0f0f11", roughness: 0.7, side: THREE.BackSide });
    well.rotation.x = Math.PI / 2;
    well.position.set(x, 0, 0.08);
    g.add(well);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(fr + 0.006, 0.011, 12, 96), graphite);
    ring.position.set(x, 0, 0.185);
    g.add(ring);

    const fan = new THREE.Group();
    fan.position.set(x, 0, 0.115);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 48), black);
    hub.rotation.x = Math.PI / 2;
    fan.add(hub);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.056, 48), alu);
    cap.rotation.x = Math.PI / 2;
    fan.add(cap);
    for (let i = 0; i < 11; i++) {
      const pivot = new THREE.Group();
      pivot.rotation.z = (i / 11) * Math.PI * 2;
      const b = new THREE.Mesh(bladeGeo, black);
      b.rotation.x = 0.42;
      pivot.add(b);
      fan.add(pivot);
    }
    // Alternate spin direction like real triple-fan cards
    fan.userData.dir = k === 1 ? -1 : 1;
    fans.push(fan);
    g.add(fan);
  });

  // Front corner screws
  for (const [x, y] of [[-1.5, -0.5], [1.5, -0.5], [-1.5, 0.5], [1.5, 0.5]]) {
    const sc = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.01, 16), graphite);
    sc.rotation.x = Math.PI / 2;
    sc.position.set(x, y, 0.187);
    g.add(sc);
  }

  // Backplate with print
  const back = new THREE.Mesh(new THREE.ExtrudeGeometry(rounded(L - 0.02, H - 0.02, 0.12), { depth: 0.022, bevelEnabled: false }), graphite);
  back.position.z = -0.235;
  g.add(back);
  const font = pixelFont();
  const backPrint = canvasTex(1600, 600, (c) => {
    c.fillStyle = "rgba(255,255,255,0.09)";
    for (let x = 40; x < 1600; x += 22) for (let y = 40; y < 560; y += 22) c.fillRect(x, y, 4, 4);
    c.fillStyle = "rgba(255,255,255,0.85)";
    c.font = `120px ${font}`;
    c.fillText("GPUPOD", 90, 250);
    c.font = `34px ${font}`;
    c.fillStyle = "rgba(255,255,255,0.55)";
    c.fillText("AI PRODUCTS ON A GPU ONLY YOU USE", 96, 320);
  });
  const backPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(L - 0.1, (L - 0.1) * (600 / 1600)),
    new THREE.MeshStandardMaterial({ map: backPrint, transparent: true, metalness: 0.4, roughness: 0.5 }),
  );
  backPlane.rotation.y = Math.PI;
  backPlane.position.z = -0.238;
  g.add(backPlane);

  // Light bar on the top edge
  const barTex = canvasTex(1024, 96, (c) => {
    c.fillStyle = "#000";
    c.fillRect(0, 0, 1024, 96);
    c.fillStyle = "#fff";
    c.font = `64px ${font}`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("G P U P O D", 512, 52);
  });
  const barMat = new THREE.MeshStandardMaterial({ color: "#0d0d0f", emissive: "#ffffff", emissiveMap: barTex, emissiveIntensity: 1, roughness: 0.4 });
  const bar = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.14), barMat);
  bar.rotation.x = -Math.PI / 2;
  bar.position.set(-0.35, H / 2 + 0.013, -0.01);
  g.add(bar);

  // Power connector
  const pwr = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.07, 0.11), black);
  pwr.position.set(1.0, H / 2 + 0.035, -0.05);
  g.add(pwr);

  // PCB tab with PCIe gold fingers
  const pcb = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.14, 0.02), new THREE.MeshStandardMaterial({ color: "#16251c", roughness: 0.6 }));
  pcb.position.set(-0.62, -H / 2 - 0.06, -0.18);
  g.add(pcb);
  const fingers = new THREE.InstancedMesh(new THREE.BoxGeometry(0.014, 0.09, 0.024), gold, 44);
  for (let i = 0; i < 44; i++) {
    m.makeTranslation(-1.2 + i * 0.026 + (i > 10 ? 0.03 : 0), -H / 2 - 0.085, -0.18);
    fingers.setMatrixAt(i, m);
  }
  g.add(fingers);

  // IO bracket with ports
  const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.02, H + 0.3, 0.46), steel);
  bracket.position.set(-L / 2 - 0.03, -0.1, -0.02);
  g.add(bracket);
  const tab = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.02, 0.46), steel);
  tab.position.set(-L / 2 - 0.12, H / 2 + 0.05, -0.02);
  g.add(tab);
  [-0.38, -0.18, 0.02, 0.22].forEach((y, i) => {
    const port = new THREE.Mesh(new THREE.BoxGeometry(0.03, i === 3 ? 0.08 : 0.1, i === 3 ? 0.2 : 0.16), black);
    port.position.set(-L / 2 - 0.042, y, -0.04);
    g.add(port);
  });
  for (const y of [0.36, 0.44, 0.52]) {
    const vent = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.04, 0.3), black);
    vent.position.set(-L / 2 - 0.042, y, -0.04);
    g.add(vent);
  }

  return { group: g, fans, barMat };
}

export default function GpuScene() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let dead = false;
    let stop = () => {};
    // The backplate print uses the pixel font: wait for it, never more than 1.2 s
    const font = getComputedStyle(document.documentElement).getPropertyValue("--font-geist-pixel-square").trim();
    Promise.race([document.fonts.load(`64px ${font}`), new Promise((r) => setTimeout(r, 1200))]).then(() => {
      if (!dead) stop = start();
    });
    return () => { dead = true; stop(); };

    function start() {
    const canvas = ref.current!;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    // No pre-blur pass (its shader is the slowest to compile) and 128 px: enough for these rough metals
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0, 0.1, 100, { size: 128 }).texture;
    scene.environmentIntensity = 0.9;
    const key = new THREE.DirectionalLight("#ffffff", 1.6);
    key.position.set(-3, 5, 6);
    scene.add(key);
    const rim = new THREE.DirectionalLight("#cfc6ff", 1.2);
    rim.position.set(4, -2, -5);
    scene.add(rim);

    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
    camera.position.set(0, 0, 10);

    const { group, fans, barMat } = buildGpu();
    const holder = new THREE.Group();
    holder.add(group);
    scene.add(holder);

    const maxDpr = Math.min(devicePixelRatio, 2);
    const size = () => {
      const w = innerWidth, h = innerHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    size();
    addEventListener("resize", size);

    // Mouse tilt
    const tilt = { x: 0, y: 0 };
    const onMove = (e: PointerEvent) => {
      tilt.x = (e.clientY / innerHeight - 0.5) * 0.4;
      tilt.y = (e.clientX / innerWidth - 0.5) * 0.8;
    };
    addEventListener("pointermove", onMove);

    // Pixel reveal: render coarse, then step up to full resolution
    const pr = { v: reduce ? maxDpr : 0.035 };
    renderer.setPixelRatio(pr.v);
    size();
    canvas.style.imageRendering = "pixelated";
    const reveal = gsap.to(pr, {
      v: maxDpr, duration: reduce ? 0 : 0.9, ease: "steps(8)", paused: true,
      onUpdate: () => { renderer.setPixelRatio(pr.v); size(); },
      onComplete: () => { canvas.style.imageRendering = "auto"; },
    });

    const cur = { x: 0, y: 0, hover: 0 };
    let t = 0;
    const TAU = Math.PI * 2;
    const tick = (_time: number, dt: number) => {
      if (!gpu.on) return;
      const d = Math.min(dt, 50) / 1000;
      const ease = (rate: number) => 1 - Math.exp(-d * rate); // frame-rate independent damping
      t += d;

      // Follow the cursor; less while dragging so the drag feels direct
      const follow = gpu.dragging ? 0.3 : 1;
      cur.x += (tilt.x * follow - cur.x) * ease(4);
      cur.y += (tilt.y * follow - cur.y) * ease(4);
      cur.hover += (gpu.hover - cur.hover) * ease(6);

      // Drag inertia, then settle on the nearest full turn so the scroll pose still lines up
      if (!gpu.dragging) {
        // velocities are per 1/60 s, scaled by real time so every frame rate coasts the same
        gpu.dragY += gpu.velY * d * 60;
        gpu.dragX += gpu.velX * d * 60;
        gpu.velY *= Math.exp(-d * 3);
        gpu.velX *= Math.exp(-d * 5);
        if (Math.abs(gpu.velY) < 0.02) gpu.dragY += (Math.round(gpu.dragY / TAU) * TAU - gpu.dragY) * ease(3);
        gpu.dragX += (0 - gpu.dragX) * ease(3);
      }

      const narrow = Math.min(1, camera.aspect / 1.5);
      const lift = cur.hover * 0.12;
      holder.position.set(
        gpu.x * narrow * narrow + cur.y * 0.25,
        gpu.y + lift + (reduce ? 0 : Math.sin(t * 1.2) * 0.05),
        gpu.z,
      );
      holder.rotation.set(gpu.rx + cur.x + gpu.dragX, gpu.ry + cur.y + gpu.dragY, gpu.rz);
      holder.scale.setScalar(gpu.s * (0.55 + 0.45 * narrow) * (1 + cur.hover * 0.04));
      const spin = gpu.spin + cur.hover * 4 + Math.abs(gpu.velY) * 40;
      for (const f of fans) f.rotation.z -= d * 7 * spin * f.userData.dir;
      barMat.emissiveIntensity = (gpu.glow + cur.hover * 0.8) * 3;
      renderer.render(scene, camera);
    };
    // Compile every shader before the first frame (no hitch on first render), then tell the page
    let live = true;
    renderer.compileAsync(scene, camera).catch(() => {}).then(() => {
      if (!live) return;
      tick(0, 16);
      gsap.ticker.add(tick);
      reveal.play();
      gpu.ready = true;
      dispatchEvent(new Event("gpu:ready"));
    });

    return () => {
      live = false;
      gsap.ticker.remove(tick);
      reveal.kill();
      removeEventListener("resize", size);
      removeEventListener("pointermove", onMove);
      renderer.dispose();
      pmrem.dispose();
    };
    }
  }, []);

  return <canvas ref={ref} id="gpu-canvas" aria-hidden="true" />;
}
