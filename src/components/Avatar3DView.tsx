import { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, ContactShadows, Environment } from "@react-three/drei";
import * as THREE from "three";

type AvatarParams = {
  height: number;
  body: number;
  face: number;
};

type Avatar3DViewProps = {
  params: AvatarParams;
  baseModel: string;
};

function Mannequin({ params, baseModel }: { params: AvatarParams; baseModel: string }) {
  const groupRef = useRef<THREE.Group>(null);

  // Map 0-100 params to scale factors
  // Height: 50 is 1.0 scale. Range 0.8 to 1.2
  const scaleY = 0.8 + (params.height / 100) * 0.4;
  
  // Body (width/thickness): 50 is 1.0 scale. Range 0.8 to 1.2
  const scaleXZ = 0.8 + (params.body / 100) * 0.4;

  // Face (head size): 50 is 1.0 scale. Range 0.9 to 1.1 (subtle)
  const headScale = 0.9 + (params.face / 100) * 0.2;

  // Animation for "breathing" or subtle movement
  useFrame((state) => {
    if (groupRef.current) {
      groupRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.5) * 0.1;
      // Slight bobbing
      groupRef.current.position.y = Math.sin(state.clock.elapsedTime * 1) * 0.02;
    }
  });

  // Color based on baseModel
  const color = baseModel === "anime" ? "#FFB6C1" : baseModel === "realistic" ? "#E0AC69" : "#87CEEB";

  return (
    <group ref={groupRef} position={[0, -1, 0]}>
      {/* Body */}
      <mesh position={[0, 0.75 * scaleY, 0]} scale={[scaleXZ, scaleY, scaleXZ]}>
        <capsuleGeometry args={[0.3, 1.5, 4, 8]} />
        <meshStandardMaterial color={color} roughness={0.3} />
      </mesh>

      {/* Head */}
      <mesh position={[0, 1.6 * scaleY + (headScale - 1) * 0.2, 0]} scale={[headScale, headScale, headScale]}>
        <sphereGeometry args={[0.25, 32, 32]} />
        <meshStandardMaterial color={color} roughness={0.3} />
      </mesh>
      
      {/* Eyes (simple) */}
      <mesh position={[0.1, 1.6 * scaleY + (headScale - 1) * 0.2, 0.2 * headScale]} scale={[headScale, headScale, headScale]}>
        <sphereGeometry args={[0.03, 16, 16]} />
        <meshStandardMaterial color="black" />
      </mesh>
      <mesh position={[-0.1, 1.6 * scaleY + (headScale - 1) * 0.2, 0.2 * headScale]} scale={[headScale, headScale, headScale]}>
        <sphereGeometry args={[0.03, 16, 16]} />
        <meshStandardMaterial color="black" />
      </mesh>
    </group>
  );
}

export default function Avatar3DView({ params, baseModel }: Avatar3DViewProps) {
  return (
    <div className="h-full w-full min-h-[300px] bg-zinc-100 rounded-xl overflow-hidden relative">
      <Canvas shadows camera={{ position: [0, 0, 4], fov: 50 }}>
        <color attach="background" args={["#f4f4f5"]} />
        <ambientLight intensity={0.5} />
        <spotLight position={[10, 10, 10]} angle={0.15} penumbra={1} intensity={1} castShadow />
        <pointLight position={[-10, -10, -10]} intensity={0.5} />
        
        <Mannequin params={params} baseModel={baseModel} />
        
        <ContactShadows resolution={1024} scale={10} blur={1} opacity={0.5} far={10} color="#8a8a8a" />
        <OrbitControls enablePan={false} minPolarAngle={Math.PI / 4} maxPolarAngle={Math.PI / 1.5} />
        {/* <Environment preset="city" /> */}
      </Canvas>
      
      <div className="absolute top-4 left-4 bg-white/80 backdrop-blur-sm p-2 rounded-lg text-xs text-zinc-600 pointer-events-none">
        <div>Scale Y: {(0.8 + (params.height / 100) * 0.4).toFixed(2)}x</div>
        <div>Scale XZ: {(0.8 + (params.body / 100) * 0.4).toFixed(2)}x</div>
      </div>
    </div>
  );
}
