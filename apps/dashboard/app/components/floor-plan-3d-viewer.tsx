"use client";

import { useEffect, useRef, useState } from "react";

type Table3D = {
  id: string;
  name: string;
  capacity: number;
  status: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
};

type FloorPlan3D = {
  id: string;
  name: string;
  width: number;
  height: number;
  tables: Table3D[];
};

interface FloorPlan3DViewerProps {
  floorPlan: FloorPlan3D | null;
  loading?: boolean;
}

export function FloorPlan3DViewer({ floorPlan, loading = false }: FloorPlan3DViewerProps): JSX.Element {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<any>(null);
  const cameraRef = useRef<any>(null);
  const rendererRef = useRef<any>(null);
  const groupRef = useRef<any>(null);
  const [selectedTable, setSelectedTable] = useState<string | null>(null);
  const [threeReady, setThreeReady] = useState(false);

  useEffect(() => {
    if (!containerRef.current || !floorPlan) return;

    // Import Three.js dynamically
    import("three").then((THREE) => {
      setThreeReady(true);

      // Scene setup
      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0xf8fafc);
      sceneRef.current = scene;

      // Camera setup
      const width = containerRef.current!.clientWidth;
      const height = containerRef.current!.clientHeight;
      const camera = new THREE.PerspectiveCamera(75, width / height, 0.1, 10000);
      camera.position.set(floorPlan.width / 2, 200, floorPlan.height / 2 + 100);
      camera.lookAt(floorPlan.width / 2, 0, floorPlan.height / 2);
      cameraRef.current = camera;

      // Renderer setup
      const renderer = new THREE.WebGLRenderer({ antialias: true });
      renderer.setSize(width, height);
      renderer.shadowMap.enabled = true;
      containerRef.current!.appendChild(renderer.domElement);
      rendererRef.current = renderer;

      // Lighting
      const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
      scene.add(ambientLight);

      const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
      directionalLight.position.set(floorPlan.width / 2, 300, floorPlan.height / 2);
      directionalLight.castShadow = true;
      directionalLight.shadow.camera.left = -floorPlan.width;
      directionalLight.shadow.camera.right = floorPlan.width;
      directionalLight.shadow.camera.top = floorPlan.height;
      directionalLight.shadow.camera.bottom = -floorPlan.height;
      scene.add(directionalLight);

      // Floor plane
      const floorGeometry = new THREE.PlaneGeometry(floorPlan.width, floorPlan.height);
      const floorMaterial = new THREE.MeshStandardMaterial({
        color: 0xfaf8f3,
        roughness: 0.7,
        metalness: 0.1
      });
      const floor = new THREE.Mesh(floorGeometry, floorMaterial);
      floor.rotation.x = -Math.PI / 2;
      floor.receiveShadow = true;
      floor.position.y = 0;
      scene.add(floor);

      // Floor grid
      const gridHelper = new THREE.GridHelper(
        Math.max(floorPlan.width, floorPlan.height),
        Math.max(floorPlan.width, floorPlan.height) / 50,
        0xcccccc,
        0xeeeeee
      );
      gridHelper.position.y = 0.01;
      scene.add(gridHelper);

      // Group for tables
      const group = new THREE.Group();
      scene.add(group);
      groupRef.current = group;

      // Status colors
      const statusColors: { [key: string]: number } = {
        AVAILABLE: 0x22c55e,
        OCCUPIED: 0xf97316,
        RESERVED: 0x3b82f6,
        CLEANING: 0xa78bfa
      };

      // Create tables
      const tableObjects = new Map<string, any>();
      floorPlan.tables.forEach((table) => {
        // Table top
        const tableGeometry = new THREE.BoxGeometry(table.width, 10, table.height);
        const tableMaterial = new THREE.MeshStandardMaterial({
          color: statusColors[table.status] || 0x64748b,
          metalness: 0.2,
          roughness: 0.5
        });
        const tableMesh = new THREE.Mesh(tableGeometry, tableMaterial);
        tableMesh.position.x = table.x;
        tableMesh.position.y = 5;
        tableMesh.position.z = table.y;
        tableMesh.rotation.y = (table.rotation * Math.PI) / 180;
        tableMesh.castShadow = true;
        tableMesh.receiveShadow = true;
        tableMesh.userData = { id: table.id, table };
        group.add(tableMesh);
        tableObjects.set(table.id, tableMesh);

        // Table legs
        const legGeometry = new THREE.BoxGeometry(4, 50, 4);
        const legMaterial = new THREE.MeshStandardMaterial({
          color: 0x4b5563,
          metalness: 0.3,
          roughness: 0.4
        });

        const legPositions: Array<[number, number]> = [
          [-table.width / 2 + 5, -table.height / 2 + 5],
          [table.width / 2 - 5, -table.height / 2 + 5],
          [-table.width / 2 + 5, table.height / 2 - 5],
          [table.width / 2 - 5, table.height / 2 - 5]
        ];

        legPositions.forEach(([xOffset, zOffset]) => {
          const leg = new THREE.Mesh(legGeometry, legMaterial);
          leg.position.x = table.x + xOffset;
          leg.position.y = 25;
          leg.position.z = table.y + zOffset;
          leg.castShadow = true;
          leg.receiveShadow = true;
          group.add(leg);
        });

        // Table label
        const canvas = document.createElement("canvas");
        canvas.width = 256;
        canvas.height = 256;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, 256, 256);
          const tableColor = statusColors[table.status] ?? 0x64748b;
          ctx.fillStyle = `#${tableColor.toString(16).padStart(6, "0")}`;
          ctx.font = "bold 48px Arial";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(table.name.replace("Table ", ""), 128, 100);
          ctx.font = "24px Arial";
          ctx.fillText(`Seats ${table.capacity}`, 128, 160);
        }

        const texture = new THREE.CanvasTexture(canvas);
        const labelGeometry = new THREE.PlaneGeometry(table.width, table.width);
        const labelMaterial = new THREE.MeshStandardMaterial({ map: texture });
        const label = new THREE.Mesh(labelGeometry, labelMaterial);
        label.position.x = table.x;
        label.position.y = 15;
        label.position.z = table.y;
        label.rotation.y = (table.rotation * Math.PI) / 180;
        group.add(label);
      });

      // Mouse interaction
      const raycaster = new THREE.Raycaster();
      const mouse = new THREE.Vector2();

      const onMouseClick = (event: MouseEvent) => {
        const rect = renderer.domElement.getBoundingClientRect();
        mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

        raycaster.setFromCamera(mouse, camera);
        const intersects = raycaster.intersectObjects(group.children);

        if (intersects.length > 0) {
          const firstHit = intersects[0];
          if (firstHit) {
            const firstObject = firstHit.object as any;
            if (firstObject.userData.id) {
              setSelectedTable(firstObject.userData.id);
              const material = firstObject.material as any;
              material.emissive.setHex(0x444444);
            }
          }
        } else {
          setSelectedTable(null);
          tableObjects.forEach((mesh) => {
            const material = mesh.material as any;
            material.emissive.setHex(0x000000);
          });
        }
      };

      renderer.domElement.addEventListener("click", onMouseClick);

      // Keyboard controls for camera
      const onKeyDown = (event: KeyboardEvent) => {
        const moveSpeed = 10;
        switch (event.key) {
          case "ArrowUp":
            camera.position.z -= moveSpeed;
            break;
          case "ArrowDown":
            camera.position.z += moveSpeed;
            break;
          case "ArrowLeft":
            camera.position.x -= moveSpeed;
            break;
          case "ArrowRight":
            camera.position.x += moveSpeed;
            break;
          case "+":
          case "=":
            camera.position.y -= moveSpeed;
            break;
          case "-":
            camera.position.y += moveSpeed;
            break;
        }
      };

      window.addEventListener("keydown", onKeyDown);

      // Mouse wheel zoom
      const onMouseWheel = (event: WheelEvent) => {
        event.preventDefault();
        const zoomSpeed = 5;
        if (event.deltaY > 0) {
          camera.position.y += zoomSpeed;
        } else {
          camera.position.y -= zoomSpeed;
        }
      };

      renderer.domElement.addEventListener("wheel", onMouseWheel, { passive: false });

      // Animation loop
      const animate = (): void => {
        requestAnimationFrame(animate);
        renderer.render(scene, camera);
      };
      animate();

      // Handle window resize
      const handleResize = (): void => {
        const newWidth = containerRef.current?.clientWidth || width;
        const newHeight = containerRef.current?.clientHeight || height;
        camera.aspect = newWidth / newHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(newWidth, newHeight);
      };

      window.addEventListener("resize", handleResize);

      return () => {
        window.removeEventListener("resize", handleResize);
        window.removeEventListener("keydown", onKeyDown);
        renderer.domElement.removeEventListener("wheel", onMouseWheel);
        renderer.domElement.removeEventListener("click", onMouseClick);
        containerRef.current?.removeChild(renderer.domElement);
        renderer.dispose();
      };
    });
  }, [floorPlan]);

  if (loading) {
    return (
      <div style={{ width: "100%", height: "600px", display: "flex", alignItems: "center", justifyContent: "center", background: "#f8fafc", borderRadius: "0.75rem" }}>
        <p style={{ color: "#64748b" }}>Loading 3D floor plan…</p>
      </div>
    );
  }

  if (!floorPlan) {
    return (
      <div style={{ width: "100%", height: "600px", display: "flex", alignItems: "center", justifyContent: "center", background: "#f8fafc", borderRadius: "0.75rem", border: "1px solid #e2e8f0" }}>
        <p style={{ color: "#64748b" }}>Select a floor plan to view in 3D</p>
      </div>
    );
  }

  return (
    <div style={{ background: "white", border: "1px solid #e2e8f0", borderRadius: "0.75rem", overflow: "hidden" }}>
      <div style={{ padding: "1rem", background: "#f8fafc", borderBottom: "1px solid #e2e8f0" }}>
        <h3 style={{ margin: "0 0 0.5rem 0", fontSize: "1rem", color: "#1e293b" }}>🎯 {floorPlan.name} - 3D View</h3>
        <p style={{ margin: "0", fontSize: "0.75rem", color: "#64748b" }}>
          Use Arrow Keys to pan • Scroll to zoom • Click tables to select • Layout: {floorPlan.width} × {floorPlan.height}px
        </p>
        {selectedTable && (
          <p style={{ margin: "0.5rem 0 0 0", fontSize: "0.75rem", color: "#1e40af", fontWeight: "600" }}>
            ✓ Selected: {floorPlan.tables.find((t) => t.id === selectedTable)?.name}
          </p>
        )}
      </div>
      <div ref={containerRef} style={{ width: "100%", height: "600px" }} />
    </div>
  );
}

export default FloorPlan3DViewer;
