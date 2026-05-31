import { Canvas, useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { Sphere, OrbitControls, Stars } from "@react-three/drei";

function RotatingGlobe() {
  const mesh = useRef();
  const glowMesh = useRef();
  useFrame((state, delta) => {
    if (mesh.current) {
      mesh.current.rotation.x += delta * 0.1;
      mesh.current.rotation.y += delta * 0.15;
    }
    if (glowMesh.current) {
      glowMesh.current.rotation.x += delta * 0.05;
      glowMesh.current.rotation.y += delta * 0.1;
    }
  });
  return (
    <group>
      {/* Outer glow sphere */}
      <mesh ref={glowMesh}>
        <sphereGeometry args={[3, 32, 32]} />
        <meshBasicMaterial color="#6366f1" transparent opacity={0.1} />
      </mesh>
      {/* Main sphere */}
      <mesh ref={mesh}>
        <sphereGeometry args={[2.5, 32, 32]} />
        <meshStandardMaterial
          color="#6366f1"
          metalness={0.8}
          roughness={0.2}
          emissive="#1e1b4b"
          emissiveIntensity={0.2}
        />
      </mesh>
      {/* Orbiting particles */}
      {Array.from({ length: 20 }, (_, i) => (
        <mesh key={i} position={[Math.cos(i * 0.3) * 4, Math.sin(i * 0.3) * 4, Math.sin(i * 0.5) * 2]}>
          <sphereGeometry args={[0.05, 8, 8]} />
          <meshBasicMaterial color="#a78bfa" />
        </mesh>
      ))}
    </group>
  );
}

export default function Globe3D() {
  return (
    <Canvas style={{ position: "fixed", inset: 0, zIndex: 0, pointerEvents: "none" }}>
      <ambientLight intensity={0.3} />
      <pointLight position={[10, 10, 10]} intensity={0.5} />
      <directionalLight position={[-10, -10, -5]} intensity={0.3} />
      <Stars radius={300} depth={50} count={5000} factor={4} saturation={0} fade />
      <RotatingGlobe />
    </Canvas>
  );
}
