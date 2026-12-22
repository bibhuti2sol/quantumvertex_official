'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/**
 * Site-wide 3D layer (visual only, no content):
 *  - a fixed WebGL scene behind every page: frosted-glass shapes, glossy cables and
 *    drifting particles that react to the mouse and to scrolling
 *  - a 3D hover tilt for cards
 * Respects prefers-reduced-motion and silently does nothing if WebGL is unavailable.
 */
export default function Scene3D() {
  const mountRef = useRef<HTMLDivElement>(null);

  // ───────────── WebGL scene ─────────────
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const small = window.innerWidth < 768;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !small,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return; // WebGL not available: the 2D design still works on its own
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.25 : 1.75));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.domElement.style.cssText = 'width:100%;height:100%;display:block;';
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.set(0, 0, 16);

    // Soft studio reflections make the glass read as glass
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;

    scene.add(new THREE.HemisphereLight(0xffffff, 0xc9b6f2, 0.9));
    const key = new THREE.DirectionalLight(0xffffff, 1.4);
    key.position.set(5, 8, 8);
    scene.add(key);
    const rim = new THREE.PointLight(0xb58bf0, 30, 40);
    rim.position.set(-6, -3, 6);
    scene.add(rim);

    // Materials
    const glass = new THREE.MeshPhysicalMaterial({
      color: 0xb48cf2,
      metalness: 0.1,
      roughness: 0.12,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
      transparent: true,
      opacity: 0.82,
      iridescence: 0.5,
      iridescenceIOR: 1.3,
    });
    const frost = new THREE.MeshPhysicalMaterial({
      color: 0xf1eaff,
      roughness: 0.35,
      clearcoat: 0.8,
      transparent: true,
      opacity: 0.9,
    });
    const crystal = new THREE.MeshPhysicalMaterial({
      color: 0xc9a6f5,
      roughness: 0.2,
      metalness: 0.2,
      clearcoat: 1,
      flatShading: true,
      transparent: true,
      opacity: 0.88,
    });
    const cableMat = new THREE.MeshPhysicalMaterial({
      color: 0xb27cf0,
      roughness: 0.2,
      clearcoat: 1,
      emissive: 0x7a4bd0,
      emissiveIntensity: 0.25,
    });

    const disposables: Array<{ dispose: () => void }> = [glass, frost, crystal, cableMat, envTexture, pmrem];
    const world = new THREE.Group();
    scene.add(world);

    interface Floater {
      mesh: THREE.Object3D;
      base: THREE.Vector3;
      speed: number;
      amp: number;
      spin: THREE.Vector3;
      phase: number;
    }
    const floaters: Floater[] = [];

    const addShape = (
      geometry: THREE.BufferGeometry,
      material: THREE.Material,
      pos: [number, number, number],
      opts: { speed?: number; amp?: number; spin?: [number, number, number]; rot?: [number, number, number] } = {}
    ) => {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(...pos);
      if (opts.rot) mesh.rotation.set(...opts.rot);
      world.add(mesh);
      disposables.push(geometry);
      floaters.push({
        mesh,
        base: new THREE.Vector3(...pos),
        speed: opts.speed ?? 0.6,
        amp: opts.amp ?? 0.35,
        spin: new THREE.Vector3(...(opts.spin ?? [0.1, 0.15, 0])),
        phase: Math.random() * Math.PI * 2,
      });
    };

    addShape(new THREE.SphereGeometry(1.6, 64, 64), glass, [6.2, -0.6, -2], { spin: [0.05, 0.12, 0], amp: 0.4 });
    addShape(new RoundedBoxGeometry(2.2, 2.2, 0.7, 4, 0.35), frost, [4.2, 0.5, -1], {
      rot: [0.5, -0.6, 0.3],
      spin: [0.08, 0.2, 0.05],
    });
    addShape(new THREE.ConeGeometry(1, 1.7, 3), crystal, [5.1, -2.6, 0], {
      rot: [0.3, 0.4, 0.9],
      spin: [0.2, 0.3, 0.1],
      speed: 0.8,
    });
    addShape(new THREE.TorusGeometry(0.85, 0.28, 32, 96), glass, [-9, 4.3, -5], {
      rot: [1.1, 0.4, 0],
      spin: [0.15, 0.2, 0.05],
    });
    addShape(new THREE.IcosahedronGeometry(1.1, 0), crystal, [-8.4, -3.8, -3], { spin: [0.2, 0.25, 0.1] });
    addShape(new THREE.OctahedronGeometry(0.55, 0), frost, [1.2, 3.8, -3], { spin: [0.3, 0.4, 0.1], speed: 0.9 });

    // Glossy cables (tubes along smooth curves)
    const addCable = (points: Array<[number, number, number]>, radius: number) => {
      const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
      const geo = new THREE.TubeGeometry(curve, 220, radius, 10, false);
      const mesh = new THREE.Mesh(geo, cableMat);
      world.add(mesh);
      disposables.push(geo);
      return mesh;
    };
    const cableA = addCable(
      [[1, 4, -2], [3.5, 3.2, -1], [6, 4.5, -2], [8.8, 2, -2], [7.6, -1, -1], [5, -3.2, -1], [7.8, -4.8, -2]],
      0.05
    );
    const cableB = addCable(
      [[-9.5, 0, -3], [-7, -1, -2], [-4, 0, -3], [-3, 2.5, -3], [-6, 4.8, -4]],
      0.045
    );

    // Drifting particles
    const count = small ? 60 : 140;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 26;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 18;
      positions[i * 3 + 2] = -6 + Math.random() * 8;
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const particleMat = new THREE.PointsMaterial({
      color: 0xa67be6,
      size: 0.07,
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    world.add(particles);
    disposables.push(particleGeo, particleMat);

    // Interaction state
    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    let scrollCurrent = 0;
    let scrollTarget = 0;

    const readScroll = () => {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      scrollTarget = Math.min(1, Math.max(0, window.scrollY / max));
    };
    const onPointer = (e: PointerEvent) => {
      mouse.tx = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.ty = (e.clientY / window.innerHeight) * 2 - 1;
    };
    const fit = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      // keep the composition inside narrow screens
      const s = Math.min(1, camera.aspect / 1.4);
      world.scale.setScalar(Math.max(0.55, s));
      camera.updateProjectionMatrix();
    };
    fit();
    readScroll();

    const clock = new THREE.Clock();
    let raf = 0;

    const frame = () => {
      const t = clock.getElapsedTime();

      mouse.x += (mouse.tx - mouse.x) * 0.05;
      mouse.y += (mouse.ty - mouse.y) * 0.05;
      scrollCurrent += (scrollTarget - scrollCurrent) * 0.06;

      floaters.forEach((f) => {
        f.mesh.position.y = f.base.y + Math.sin(t * f.speed + f.phase) * f.amp;
        f.mesh.position.x = f.base.x + Math.cos(t * f.speed * 0.7 + f.phase) * f.amp * 0.4;
        f.mesh.rotation.x += f.spin.x * 0.01;
        f.mesh.rotation.y += f.spin.y * 0.01;
        f.mesh.rotation.z += f.spin.z * 0.01;
      });
      cableA.rotation.z = Math.sin(t * 0.3) * 0.03;
      cableB.rotation.z = Math.cos(t * 0.25) * 0.03;
      particles.rotation.y = t * 0.02;
      particles.position.y = Math.sin(t * 0.2) * 0.3;

      // scroll: the whole composition turns and drifts as the page moves
      world.position.y = scrollCurrent * 6;
      world.rotation.y = scrollCurrent * Math.PI * 1.1 + mouse.x * 0.18;
      world.rotation.x = mouse.y * 0.1;
      camera.position.x = mouse.x * 0.7;
      camera.position.y = -mouse.y * 0.4;
      camera.lookAt(0, 0, 0);

      renderer.render(scene, camera);
      raf = requestAnimationFrame(frame);
    };

    const onResize = () => {
      fit();
      readScroll();
      if (reduceMotion) renderer.render(scene, camera);
    };

    window.addEventListener('resize', onResize);
    if (reduceMotion) {
      renderer.render(scene, camera); // a single still frame
    } else {
      window.addEventListener('scroll', readScroll, { passive: true });
      window.addEventListener('pointermove', onPointer, { passive: true });
      raf = requestAnimationFrame(frame);
    }

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', readScroll);
      window.removeEventListener('pointermove', onPointer);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) mount.removeChild(renderer.domElement);
    };
  }, []);

  // ───────────── 3D card tilt ─────────────
  useEffect(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const touchOnly = window.matchMedia('(hover: none)').matches;
    if (reduceMotion || touchOnly) return;

    const selector = '.service-card, .achievement-card, .founder-card, [data-tilt]';
    const settle = 'transform 0.5s cubic-bezier(0.2, 0.8, 0.2, 1), background 0.3s, border-color 0.3s, box-shadow 0.3s';
    const follow = 'transform 0.08s ease-out, background 0.3s, border-color 0.3s, box-shadow 0.3s';
    let current: HTMLElement | null = null;
    let raf = 0;

    const reset = (el: HTMLElement) => {
      el.style.transition = settle;
      el.style.transform = '';
    };

    const onMove = (e: PointerEvent) => {
      const target = (e.target as Element | null)?.closest?.(selector) as HTMLElement | null;
      if (current && current !== target) reset(current);
      current = target;
      if (!target) return;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = target.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        target.style.transition = follow;
        target.style.transform =
          `perspective(900px) rotateX(${(-py * 10).toFixed(2)}deg) rotateY(${(px * 12).toFixed(2)}deg) translateZ(14px)`;
      });
    };
    const onLeaveWindow = () => {
      if (current) reset(current);
      current = null;
    };

    document.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeaveWindow);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeaveWindow);
      if (current) reset(current);
    };
  }, []);

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      style={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none' }}
    />
  );
}
