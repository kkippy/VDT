import { Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, ContactShadows, Environment, Html, Loader } from "@react-three/drei";
import { ModelViewer } from "./ModelViewer";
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

export default function Avatar3DView({ params, baseModel }: Avatar3DViewProps) {
  // 暂时使用硬编码的 FBX 路径，未来可以根据 baseModel 切换
  const modelUrl = "/models/Pain Gesture.fbx";

  return (
    <div className="h-full w-full min-h-[300px] bg-zinc-100 rounded-xl overflow-hidden relative">
      <Canvas shadows dpr={[1, 2]} camera={{ position: [0, 100, 400], fov: 45 }}>
        <color attach="background" args={["#f4f4f5"]} />
        <ambientLight intensity={0.5} />
        <spotLight position={[100, 200, 100]} angle={0.15} penumbra={1} intensity={1} castShadow />
        <pointLight position={[-100, -100, -100]} intensity={0.5} />
        
        <Suspense fallback={<Html center>加载中...</Html>}>
          <ModelViewer url={modelUrl} params={params} />
        </Suspense>
        
        <ContactShadows resolution={1024} scale={500} blur={1} opacity={0.5} far={100} color="#8a8a8a" />
        <OrbitControls enablePan={true} minPolarAngle={Math.PI / 4} maxPolarAngle={Math.PI / 1.5} target={[0, 100, 0]} />
        <Environment preset="city" />
      </Canvas>
      
      <div className="absolute top-4 left-4 bg-white/80 backdrop-blur-sm p-2 rounded-lg text-xs text-zinc-600 pointer-events-none">
        <div>Scale Y: {(0.8 + (params.height / 100) * 0.4).toFixed(2)}x</div>
        <div>Scale XZ: {(0.8 + (params.body / 100) * 0.4).toFixed(2)}x</div>
      </div>
      <Loader />
    </div>
  );
}

