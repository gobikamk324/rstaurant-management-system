import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Pause, Play } from 'lucide-react';

export default function Dashboard3DScene({ restaurants = [], foods = [], height = 360 }) {
  const mountRef = useRef(null);
  const [hoveredNode, setHoveredNode] = useState(null);
  const [autoRotate, setAutoRotate] = useState(true);
  const autoRotateRef = useRef(true);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 600;
    const h = height;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#071120');
    scene.fog = new THREE.FogExp2('#071120', 0.035);

    const camera = new THREE.PerspectiveCamera(45, width / h, 0.1, 100);
    camera.position.set(0, 9, 14);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Subtle cyber grid
    const grid = new THREE.GridHelper(22, 22, 0x1e293b, 0x111827);
    grid.position.y = -0.02;
    scene.add(grid);

    // Ambient & point lights
    scene.add(new THREE.AmbientLight(0xffffff, 0.8));
    const blueLight = new THREE.PointLight(0x14b8a6, 3, 25);
    blueLight.position.set(5, 8, 5);
    scene.add(blueLight);

    const purpleLight = new THREE.PointLight(0x0d9488, 2.5, 25);
    purpleLight.position.set(-6, 6, -4);
    scene.add(purpleLight);

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // Central Hub Ring
    const hubGeo = new THREE.TorusGeometry(1.6, 0.06, 16, 64);
    const hubMat = new THREE.MeshStandardMaterial({
      color: 0x14b8a6,
      emissive: 0x0d9488,
      emissiveIntensity: 0.8,
      roughness: 0.2,
      metalness: 0.8,
    });
    const hubRing = new THREE.Mesh(hubGeo, hubMat);
    hubRing.rotation.x = Math.PI / 2;
    hubRing.position.y = 0.2;
    rootGroup.add(hubRing);

    // Core sphere
    const coreGeo = new THREE.IcosahedronGeometry(0.65, 1);
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0x14b8a6,
      emissiveIntensity: 0.9,
      wireframe: true,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    coreMesh.position.y = 0.9;
    rootGroup.add(coreMesh);

    // Restaurant 3D Pillars
    const interactiveMeshes = [];
    const nodeList = restaurants.length > 0
      ? restaurants.slice(0, 8)
      : [
          { _id: '1', name: 'Main Kitchen', isActive: true },
          { _id: '2', name: 'Downtown Bistro', isActive: true },
          { _id: '3', name: 'Harbor Grill', isActive: true },
          { _id: '4', name: 'Skyline Lounge', isActive: false },
        ];

    const radius = 5.2;
    nodeList.forEach((rest, idx) => {
      const angle = (idx / nodeList.length) * Math.PI * 2;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;

      const itemCount = foods.filter(
        (f) => f.restaurant?._id === rest._id || f.restaurant === rest._id
      ).length;
      const pillarHeight = Math.max(0.8, Math.min(4.2, 0.8 + itemCount * 0.45));

      const colorHex = rest.isActive !== false ? 0x14b8a6 : 0xffffff;
      const geo = new THREE.BoxGeometry(0.85, pillarHeight, 0.85);
      const mat = new THREE.MeshStandardMaterial({
        color: colorHex,
        emissive: colorHex,
        emissiveIntensity: 0.25,
        roughness: 0.25,
        metalness: 0.6,
        transparent: true,
        opacity: 0.9,
      });

      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, pillarHeight / 2, z);
      mesh.userData = {
        name: rest.name,
        items: itemCount,
        status: rest.isActive !== false ? 'Active' : 'Inactive',
      };
      rootGroup.add(mesh);
      interactiveMeshes.push(mesh);

      // Glowing base ring
      const baseGeo = new THREE.RingGeometry(0.55, 0.72, 24);
      const baseMat = new THREE.MeshBasicMaterial({
        color: colorHex,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.5,
      });
      const baseRing = new THREE.Mesh(baseGeo, baseMat);
      baseRing.rotation.x = -Math.PI / 2;
      baseRing.position.set(x, 0.02, z);
      rootGroup.add(baseRing);

      // Connection line to center
      const lineGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0.2, 0),
        new THREE.Vector3(x, 0.2, z),
      ]);
      const lineMat = new THREE.LineBasicMaterial({
        color: 0x3b82f6,
        transparent: true,
        opacity: 0.35,
      });
      rootGroup.add(new THREE.Line(lineGeo, lineMat));
    });

    // Floating particles
    const particleCount = 60;
    const pGeo = new THREE.BufferGeometry();
    const pPos = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      pPos[i * 3] = (Math.random() - 0.5) * 18;
      pPos[i * 3 + 1] = Math.random() * 5 + 0.5;
      pPos[i * 3 + 2] = (Math.random() - 0.5) * 18;
    }
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const pMat = new THREE.PointsMaterial({ color: 0x60a5fa, size: 0.08, transparent: true, opacity: 0.65 });
    const particles = new THREE.Points(pGeo, pMat);
    rootGroup.add(particles);

    // Mouse drag orbit + raycaster hover
    let isDragging = false;
    let prevX = 0;
    let prevY = 0;
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    const onPointerDown = (e) => {
      isDragging = true;
      prevX = e.clientX;
      prevY = e.clientY;
    };
    const onPointerUp = () => {
      isDragging = false;
    };
    const onPointerMove = (e) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      if (isDragging) {
        const dx = e.clientX - prevX;
        const dy = e.clientY - prevY;
        rootGroup.rotation.y += dx * 0.008;
        rootGroup.rotation.x = Math.max(-0.4, Math.min(0.6, rootGroup.rotation.x + dy * 0.005));
        prevX = e.clientX;
        prevY = e.clientY;
      }

      raycaster.setFromCamera(mouse, camera);
      const hits = raycaster.intersectObjects(interactiveMeshes);
      if (hits.length > 0) {
        setHoveredNode(hits[0].object.userData);
        renderer.domElement.style.cursor = 'pointer';
      } else {
        setHoveredNode(null);
        renderer.domElement.style.cursor = isDragging ? 'grabbing' : 'grab';
      }
    };

    const domElem = renderer.domElement;
    domElem.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    domElem.addEventListener('pointermove', onPointerMove);

    let animId;
    const animate = () => {
      animId = requestAnimationFrame(animate);
      if (autoRotateRef.current && !isDragging) {
        rootGroup.rotation.y += 0.0035;
      }
      coreMesh.rotation.y -= 0.01;
      coreMesh.rotation.x += 0.005;
      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 600;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animId);
      domElem.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      domElem.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
    };
  }, [restaurants, foods, height]);

  return (
    <div className="scene3d-wrapper">
      <div className="scene3d-toolbar">
        <div className="scene3d-badge">
          <span className="pulse-dot" />
          <span>3D Operations Topology • Drag to Orbit</span>
        </div>
        <button
          type="button"
          className="scene3d-toggle"
          onClick={() => setAutoRotate((v) => !v)}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
        >
          {autoRotate ? <><Pause size={14} /> Pause Orbit</> : <><Play size={14} /> Resume Orbit</>}
        </button>
      </div>
      <div ref={mountRef} className="scene3d-canvas" style={{ height: `${height}px` }} />
      {hoveredNode && (
        <div className="scene3d-tooltip">
          <strong>{hoveredNode.name}</strong>
          <span>{hoveredNode.items} menu items • {hoveredNode.status}</span>
        </div>
      )}
    </div>
  );
}
