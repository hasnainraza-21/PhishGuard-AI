import { Canvas, useFrame } from "@react-three/fiber";
import { useRef } from "react";

function TechOrb() {
  const outerRef  = useRef();
  const ring1Ref  = useRef();
  const ring2Ref  = useRef();
  const ring3Ref  = useRef();
  const innerRef  = useRef();

  useFrame((_, delta) => {
    if (outerRef.current) {
      outerRef.current.rotation.y += delta * 0.05;
      outerRef.current.rotation.x += delta * 0.02;
    }
    if (ring1Ref.current) ring1Ref.current.rotation.y += delta * 0.20;
    if (ring2Ref.current) ring2Ref.current.rotation.x += delta * 0.15;
    if (ring3Ref.current) ring3Ref.current.rotation.z += delta * 0.11;
    if (innerRef.current) {
      innerRef.current.rotation.y -= delta * 0.24;
      innerRef.current.rotation.x -= delta * 0.13;
    }
  });

  return (
    <group position={[2.8, -0.4, -2]}>
      {/* Outer wireframe sphere */}
      <mesh ref={outerRef}>
        <sphereGeometry args={[2.0, 22, 22]} />
        <meshBasicMaterial color="#00ff41" wireframe transparent opacity={0.07} />
      </mesh>

      {/* Ring 1 — equatorial, fast green */}
      <mesh ref={ring1Ref}>
        <torusGeometry args={[1.3, 0.018, 6, 80]} />
        <meshBasicMaterial color="#00ff41" transparent opacity={0.55} />
      </mesh>

      {/* Ring 2 — tilted, cyan */}
      <mesh ref={ring2Ref} rotation={[Math.PI / 3.5, 0.3, 0]}>
        <torusGeometry args={[1.55, 0.014, 6, 80]} />
        <meshBasicMaterial color="#00e5ff" transparent opacity={0.38} />
      </mesh>

      {/* Ring 3 — near-polar, dim green */}
      <mesh ref={ring3Ref} rotation={[0, 0, Math.PI / 2.2]}>
        <torusGeometry args={[1.8, 0.011, 6, 80]} />
        <meshBasicMaterial color="#00ff41" transparent opacity={0.28} />
      </mesh>

      {/* Inner icosahedron core */}
      <mesh ref={innerRef}>
        <icosahedronGeometry args={[0.42, 1]} />
        <meshBasicMaterial color="#00ff41" wireframe transparent opacity={0.65} />
      </mesh>

      {/* Center dot */}
      <mesh>
        <sphereGeometry args={[0.14, 8, 8]} />
        <meshBasicMaterial color="#00ff41" />
      </mesh>
    </group>
  );
}

export default function Globe3D() {
  return (
    <Canvas
      style={{ position: "fixed", inset: 0, zIndex: 0, pointerEvents: "none" }}
      camera={{ position: [0, 0, 6], fov: 50 }}
      gl={{ antialias: true }}
    >
      <ambientLight intensity={0.3} />
      <TechOrb />
    </Canvas>
  );
}
