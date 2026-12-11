"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  RoundedBox,
  OrbitControls,
  Float,
  Environment,
  ContactShadows,
  Html,
} from "@react-three/drei";
import * as THREE from "three";

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const onChange = (e) => setReduced(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return reduced;
}

function useScreenTexture() {
  return useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 1024;
    const ctx = canvas.getContext("2d");
    const g = ctx.createLinearGradient(0, 0, 512, 1024);
    g.addColorStop(0, "#2563eb");
    g.addColorStop(0.55, "#1d3fa8");
    g.addColorStop(1, "#16a085");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 1024);

    // "NEW" ribbon — small added badge, clear of the headline text below
    ctx.fillStyle = "#f59e0b";
    ctx.beginPath();
    ctx.roundRect(356, 40, 112, 44, 10);
    ctx.fill();
    ctx.fillStyle = "#1c1300";
    ctx.font = "800 20px sans-serif";
    ctx.fillText("NEW", 388, 69);

    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.font = "600 28px sans-serif";
    ctx.fillText("ZUBAIR MOBILE", 48, 150);
    ctx.font = "800 76px sans-serif";
    ctx.fillText("Next-gen", 48, 300);
    ctx.fillText("flagships", 48, 385);
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    ctx.beginPath();
    ctx.roundRect(48, 860, 416, 90, 28);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.font = "700 34px sans-serif";
    ctx.fillText("From Rs. 89,999", 84, 918);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }, []);
}

// New: a soft diagonal highlight that sweeps across the screen on a loop —
// the 3D counterpart of the CSS "shine sweep" used on the 2D auth card.
function ScreenShine() {
  const ref = useRef(null);
  const reducedMotion = usePrefersReducedMotion();

  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext("2d");
    const g = ctx.createLinearGradient(0, 0, 64, 64);
    g.addColorStop(0, "rgba(255,255,255,0)");
    g.addColorStop(0.5, "rgba(255,255,255,0.35)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(canvas);
  }, []);

  useFrame(({ clock }) => {
    if (reducedMotion || !ref.current) return;
    const t = (clock.elapsedTime % 4) / 4; // 4s loop
    ref.current.position.x = THREE.MathUtils.lerp(-0.9, 0.9, t);
  });

  if (reducedMotion) return null;

  return (
    <mesh ref={ref} position={[-0.9, 0, 0.09]} rotation={[0, 0, Math.PI / 7]}>
      <planeGeometry args={[0.4, 3.4]} />
      <meshBasicMaterial
        map={texture}
        transparent
        opacity={0.5}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </mesh>
  );
}

// New: floating spec callouts anchored to points on the phone — gives it
// that "product showcase" feel without any extra geometry.
function SpecChip({ position, children }) {
  return (
    <Html position={position} center distanceFactor={8} zIndexRange={[10, 0]}>
      <div className="pointer-events-none select-none whitespace-nowrap rounded-full border border-white/15 bg-black/40 px-3 py-1 text-xs font-semibold text-white shadow-lg backdrop-blur-md">
        {children}
      </div>
    </Html>
  );
}

function Phone({ spin, hovered }) {
  const group = useRef(null);
  const screen = useScreenTexture();
  const mountProgress = useRef(0);

  useFrame((_, delta) => {
    if (!group.current) return;
    // Gentle mount-in: scales up from 0.88 to 1 over roughly the first ~0.7s.
    mountProgress.current = Math.min(1, mountProgress.current + delta * 1.4);
    group.current.scale.setScalar(
      THREE.MathUtils.lerp(0.88, 1, mountProgress.current),
    );
    // Auto-spin, paused on hover so people can actually look at it.
    if (spin && !hovered) group.current.rotation.y += delta * 0.35;
  });

  return (
    <group ref={group} rotation={[0.05, -0.5, 0.04]}>
      {/* body */}
      <RoundedBox args={[1.5, 3.1, 0.17]} radius={0.2} smoothness={4}>
        <meshStandardMaterial
          color="#1c2740"
          metalness={0.9}
          roughness={0.22}
          envMapIntensity={1.1}
        />
      </RoundedBox>
      {/* screen */}
      <mesh position={[0, 0, 0.088]}>
        <planeGeometry args={[1.38, 2.98]} />
        <meshBasicMaterial map={screen} toneMapped={false} />
      </mesh>
      <ScreenShine />
      {/* punch hole */}
      <mesh position={[0, 1.35, 0.092]}>
        <circleGeometry args={[0.05, 24]} />
        <meshBasicMaterial color="#000" />
      </mesh>
      {/* camera island (back) */}
      <RoundedBox
        args={[0.66, 0.66, 0.05]}
        radius={0.12}
        position={[-0.38, 1.07, -0.11]}
      >
        <meshStandardMaterial
          color="#0b1220"
          metalness={0.7}
          roughness={0.3}
          envMapIntensity={1.2}
        />
      </RoundedBox>
      {[
        [-0.55, 1.24],
        [-0.22, 1.24],
        [-0.38, 0.9],
      ].map(([x, y], i) => (
        <mesh key={i} position={[x, y, -0.15]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.11, 0.11, 0.05, 28]} />
          <meshStandardMaterial
            color="#05070d"
            metalness={0.95}
            roughness={0.1}
            envMapIntensity={1.4}
          />
        </mesh>
      ))}

      <SpecChip position={[1.25, 0.9, 0.1]}>5G Ready</SpecChip>
      <SpecChip position={[-1.25, -0.2, 0.1]}>108MP Camera</SpecChip>
      <SpecChip position={[1.1, -1.3, 0.1]}>6000mAh</SpecChip>
    </group>
  );
}

export default function PhoneScene({ spin = true }) {
  const [hovered, setHovered] = useState(false);
  const reducedMotion = usePrefersReducedMotion();
  const effectiveSpin = spin && !reducedMotion;

  return (
    <Canvas
      dpr={[1, 1.75]}
      camera={{ position: [0, 0, 6.2], fov: 38 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      onPointerOver={() => setHovered(true)}
      onPointerOut={() => setHovered(false)}
      aria-label="Interactive 3D smartphone. Drag to rotate."
    >
      <ambientLight intensity={0.9} />
      <directionalLight position={[3, 4, 5]} intensity={2.2} />
      <directionalLight
        position={[-4, -2, -3]}
        intensity={1.1}
        color="#16a085"
      />
      <pointLight position={[0, 2, 4]} intensity={8} color="#2563eb" />
      {/* New: environment reflections give the metal body real highlights
          instead of flat shading. background=false keeps it invisible. */}
      <Environment preset="city" background={false} />
      <Float
        speed={effectiveSpin ? 1.6 : 0}
        rotationIntensity={0.15}
        floatIntensity={effectiveSpin ? 0.6 : 0}
      >
        <Phone spin={effectiveSpin} hovered={hovered} />
      </Float>
      {/* New: grounds the phone with a soft shadow instead of it floating in void */}
      <ContactShadows
        position={[0, -1.7, 0]}
        opacity={0.45}
        scale={6}
        blur={2.4}
        far={2.2}
        color="#000000"
      />
      <OrbitControls
        enableZoom={false}
        enablePan={false}
        minPolarAngle={Math.PI / 2.6}
        maxPolarAngle={Math.PI / 1.7}
      />
    </Canvas>
  );
}
