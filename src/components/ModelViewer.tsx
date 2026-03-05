import { useRef, useEffect, useMemo } from "react";
import { useLoader } from "@react-three/fiber";
import { FBXLoader } from "three-stdlib";
import * as THREE from "three";

type AvatarParams = {
  height: number;
  body: number;
  face: number;
};

type ModelViewerProps = {
  url: string;
  params: AvatarParams;
};

export function ModelViewer({ url, params }: ModelViewerProps) {
  const fbx = useLoader(FBXLoader, url);
  const groupRef = useRef<THREE.Group>(null);

  // 使用 useMemo 克隆场景，避免每次渲染都创建新对象
  const scene = useMemo(() => fbx.clone(), [fbx]);

  useEffect(() => {
    // 遍历模型并启用阴影
    scene.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
  }, [scene]);

  useEffect(() => {
    if (groupRef.current) {
      // 1. 计算模型的原始包围盒高度
      // 先重置缩放以获取原始尺寸
      groupRef.current.scale.set(1, 1, 1);
      groupRef.current.updateMatrixWorld(true);

      const box = new THREE.Box3().setFromObject(groupRef.current);
      const size = new THREE.Vector3();
      box.getSize(size);
      
      console.log("Original Size:", size);

      // 2. 设定目标高度（例如 180 单位/厘米）
      const targetHeight = 180;
      const autoScale = size.y > 0 ? targetHeight / size.y : 1;

      // 3. 应用参数变形
      const heightFactor = 1 + (params.height - 50) / 200; 
      const bodyFactor = 1 + (params.body - 50) / 200; 

      // 4. 最终缩放
      const finalScaleY = autoScale * heightFactor;
      const finalScaleXZ = autoScale * bodyFactor;

      groupRef.current.scale.set(finalScaleXZ, finalScaleY, finalScaleXZ);
      groupRef.current.updateMatrixWorld(true); // 强制更新矩阵
    }
  }, [params, scene]);

  return (
    <group ref={groupRef} position={[0, -100, 0]}>
      <primitive object={scene} />
    </group>
  );
}
