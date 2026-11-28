import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ThemeMode } from '../types';

interface ThreeSpinWheelProps {
  segments: number[];
  targetIndex: number | null;
  spinTriggerId: number;
  theme: ThemeMode;
  onSpinComplete: () => void;
}

const _vec3 = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();

function buildWheelFaceTexture(segments: number[], maxAniso: number): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;
  const radius = size * 0.485;
  const count = segments.length;
  const slice = (Math.PI * 2) / count;

  ctx.clearRect(0, 0, size, size);

  for (let i = 0; i < count; i++) {
    // Segment 0 centered at top (-PI/2) when wheel.rotation.z === 0
    const startAngle = -Math.PI / 2 - slice / 2 + i * slice;
    const endAngle = startAngle + slice;
    const isRed = i % 2 === 0;

    const grad = ctx.createRadialGradient(cx, cy, 40, cx, cy, radius);
    if (isRed) {
      grad.addColorStop(0, '#e11d2a');
      grad.addColorStop(1, '#9e0914');
    } else {
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(1, '#f4e8e9');
    }

    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, radius, startAngle, endAngle);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    // Gold hairline separator
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Prize label radially aligned so text stays crisp
    const midAngle = startAngle + slice / 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(midAngle + Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.fillStyle = isRed ? '#ffffff' : '#9e0914';
    ctx.font = '800 54px "Outfit", system-ui, sans-serif';
    ctx.fillText(`₹${segments[i]}`, 0, -radius * 0.66);

    ctx.fillStyle = isRed ? 'rgba(255,255,255,0.85)' : 'rgba(158,9,20,0.72)';
    ctx.font = '700 22px "DM Sans", system-ui, sans-serif';
    ctx.fillText('CASH', 0, -radius * 0.48);
    ctx.restore();
  }

  // Outer gold inner-ring accent
  ctx.beginPath();
  ctx.arc(cx, cy, radius - 4, 0, Math.PI * 2);
  ctx.strokeStyle = '#e5c158';
  ctx.lineWidth = 10;
  ctx.stroke();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAniso;
  texture.needsUpdate = true;
  return texture;
}

function buildContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 124);
  grad.addColorStop(0, 'rgba(0,0,0,0.48)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.18)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const ThreeSpinWheel: React.FC<ThreeSpinWheelProps> = ({
  segments,
  targetIndex,
  spinTriggerId,
  theme,
  onSpinComplete,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const themeRef = useRef<ThemeMode>(theme);
  const onCompleteRef = useRef(onSpinComplete);
  const spinStateRef = useRef<{
    spinning: boolean;
    startRot: number;
    endRot: number;
    elapsed: number;
    duration: number;
    celebrateTime: number;
  }>({
    spinning: false,
    startRot: 0,
    endRot: 0,
    elapsed: 0,
    duration: 4.2,
    celebrateTime: 0,
  });

  const sceneRefs = useRef<{
    scene?: THREE.Scene;
    renderer?: THREE.WebGLRenderer;
    wheelGroup?: THREE.Group;
    requestRender?: () => void;
    ensureLoop?: () => void;
  }>({});

  useEffect(() => {
    themeRef.current = theme;
    const s = sceneRefs.current.scene;
    if (s) {
      const bgHex = theme === 'dark' ? 0x161216 : 0xfbf4f5;
      s.background = new THREE.Color(bgHex);
      if (s.fog instanceof THREE.FogExp2) {
        s.fog.color.setHex(bgHex);
      }
      sceneRefs.current.requestRender?.();
    }
  }, [theme]);

  useEffect(() => {
    onCompleteRef.current = onSpinComplete;
  }, [onSpinComplete]);

  // Trigger spin animation when spinTriggerId increments
  useEffect(() => {
    if (spinTriggerId === 0 || targetIndex === null || !sceneRefs.current.wheelGroup) return;
    const count = segments.length;
    const sliceAngle = (Math.PI * 2) / count;
    // Rotate clockwise/counter-clockwise so targetIndex lands at top pointer (0 rad)
    const desiredMod = (-targetIndex * sliceAngle) % (Math.PI * 2);
    const currentRot = sceneRefs.current.wheelGroup.rotation.z;
    const currentMod = currentRot % (Math.PI * 2);
    let delta = desiredMod - currentMod;
    if (delta > 0) delta -= Math.PI * 2;
    const extraSpins = -Math.PI * 2 * 6; // 6 full dramatic turns

    spinStateRef.current = {
      spinning: true,
      startRot: currentRot,
      endRot: currentRot + extraSpins + delta,
      elapsed: 0,
      duration: 4.1,
      celebrateTime: 0,
    };
    sceneRefs.current.ensureLoop?.();
  }, [spinTriggerId, targetIndex, segments.length]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || 360;
    const height = container.clientHeight || 340;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const initBg = themeRef.current === 'dark' ? 0x161216 : 0xfbf4f5;
    scene.background = new THREE.Color(initBg);
    scene.fog = new THREE.FogExp2(initBg, 0.045);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 60);
    camera.position.set(0, 0.35, 6.4);
    camera.lookAt(0, -0.05, 0);

    // Studio warm key + cool fill lighting
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x3b181b, 0.7);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff4e0, 1.8);
    keyLight.position.set(3.2, 4.8, 5.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -3.2;
    keyLight.shadow.camera.right = 3.2;
    keyLight.shadow.camera.top = 3.2;
    keyLight.shadow.camera.bottom = -3.2;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xffb4b9, 0.85);
    rimLight.position.set(-4.0, 2.0, -3.5);
    scene.add(rimLight);

    // Materials (varied roughness/metalness across adjacent parts)
    const brushedGoldMat = new THREE.MeshPhysicalMaterial({
      color: 0xe6b94c,
      metalness: 0.92,
      roughness: 0.2,
      clearcoat: 0.4,
      anisotropy: 0.7,
    });
    const crimsonMetalMat = new THREE.MeshPhysicalMaterial({
      color: 0xb90c17,
      metalness: 0.45,
      roughness: 0.25,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
    });
    const darkStandMat = new THREE.MeshStandardMaterial({
      color: 0x261a1d,
      metalness: 0.65,
      roughness: 0.48,
    });

    // Grounded Pedestal Assembly (bottom-center pivot flush on ground y = -2.1)
    const standGroup = new THREE.Group();
    standGroup.position.set(0, -2.1, -0.18);

    const baseGeo = new THREE.CylinderGeometry(1.1, 1.28, 0.18, 48);
    const baseMesh = new THREE.Mesh(baseGeo, darkStandMat);
    baseMesh.position.y = 0.09;
    baseMesh.receiveShadow = true;
    standGroup.add(baseMesh);

    const baseTrimGeo = new THREE.TorusGeometry(1.12, 0.035, 16, 48);
    const baseTrimMesh = new THREE.Mesh(baseTrimGeo, brushedGoldMat);
    baseTrimMesh.rotation.x = Math.PI / 2;
    baseTrimMesh.position.y = 0.18;
    standGroup.add(baseTrimMesh);

    const neckPoints = [
      new THREE.Vector2(0.28, 0.18),
      new THREE.Vector2(0.2, 0.7),
      new THREE.Vector2(0.16, 1.5),
      new THREE.Vector2(0.24, 2.05),
    ];
    const neckGeo = new THREE.LatheGeometry(neckPoints, 32);
    const neckMesh = new THREE.Mesh(neckGeo, crimsonMetalMat);
    neckMesh.castShadow = true;
    standGroup.add(neckMesh);

    scene.add(standGroup);

    // Contact shadow plane directly under stand
    const shadowTex = buildContactShadowTexture();
    const shadowPlaneGeo = new THREE.PlaneGeometry(3.4, 2.0);
    const shadowPlaneMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.75,
    });
    const shadowPlane = new THREE.Mesh(shadowPlaneGeo, shadowPlaneMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.set(0, -2.09, -0.18);
    scene.add(shadowPlane);

    // Rotating 3D Wheel Group
    const wheelGroup = new THREE.Group();
    wheelGroup.position.set(0, 0.1, 0);

    // 1. Backplate drum
    const drumGeo = new THREE.CylinderGeometry(1.76, 1.76, 0.18, 64);
    const drumMesh = new THREE.Mesh(drumGeo, crimsonMetalMat);
    drumMesh.rotation.x = Math.PI / 2;
    drumMesh.castShadow = true;
    wheelGroup.add(drumMesh);

    // 2. Outer beveled gold torus rim
    const outerRimGeo = new THREE.TorusGeometry(1.76, 0.1, 24, 64);
    const outerRimMesh = new THREE.Mesh(outerRimGeo, brushedGoldMat);
    outerRimMesh.position.z = 0.04;
    outerRimMesh.castShadow = true;
    wheelGroup.add(outerRimMesh);

    // 3. Textured Prize Disc Face
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const faceTex = buildWheelFaceTexture(segments, maxAniso);
    const faceGeo = new THREE.CircleGeometry(1.68, 64);
    const faceMat = new THREE.MeshStandardMaterial({
      map: faceTex,
      roughness: 0.38,
      metalness: 0.08,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const faceMesh = new THREE.Mesh(faceGeo, faceMat);
    faceMesh.position.z = 0.105;
    faceMesh.receiveShadow = true;
    wheelGroup.add(faceMesh);

    // 4. 16 Instanced Rim Stud Pins
    const pinCount = 16;
    const pinGeo = new THREE.SphereGeometry(0.046, 16, 16);
    const pinInstanced = new THREE.InstancedMesh(pinGeo, brushedGoldMat, pinCount);
    for (let i = 0; i < pinCount; i++) {
      const ang = (i / pinCount) * Math.PI * 2;
      _vec3.set(Math.cos(ang) * 1.76, Math.sin(ang) * 1.76, 0.13);
      _scale.set(1, 1, 1);
      _mat4.compose(_vec3, _quat, _scale);
      pinInstanced.setMatrixAt(i, _mat4);
    }
    pinInstanced.computeBoundingSphere();
    wheelGroup.add(pinInstanced);

    // 5. Center Brushed Gold Hub Medallion
    const hubRingGeo = new THREE.CylinderGeometry(0.36, 0.39, 0.12, 36);
    const hubRingMesh = new THREE.Mesh(hubRingGeo, brushedGoldMat);
    hubRingMesh.rotation.x = Math.PI / 2;
    hubRingMesh.position.z = 0.14;
    wheelGroup.add(hubRingMesh);

    const hubCapGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.14, 36);
    const hubCapMesh = new THREE.Mesh(hubCapGeo, crimsonMetalMat);
    hubCapMesh.rotation.x = Math.PI / 2;
    hubCapMesh.position.z = 0.16;
    wheelGroup.add(hubCapMesh);

    scene.add(wheelGroup);

    // Stationary Top Pointer Needle Assembly
    const pointerGroup = new THREE.Group();
    pointerGroup.position.set(0, 1.88, 0.22);

    const pointerShape = new THREE.Shape();
    pointerShape.moveTo(0, -0.34);
    pointerShape.lineTo(0.14, 0.08);
    pointerShape.lineTo(0, 0.18);
    pointerShape.lineTo(-0.14, 0.08);
    pointerShape.closePath();

    const pointerGeo = new THREE.ExtrudeGeometry(pointerShape, {
      depth: 0.08,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.02,
      bevelThickness: 0.02,
    });
    pointerGeo.center();
    const pointerMesh = new THREE.Mesh(pointerGeo, brushedGoldMat);
    pointerMesh.castShadow = true;
    pointerGroup.add(pointerMesh);
    scene.add(pointerGroup);

    // Celebratory floating gold coins (InstancedMesh, hidden until win)
    const coinCount = 24;
    const coinGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.025, 20);
    const coinInstanced = new THREE.InstancedMesh(coinGeo, brushedGoldMat, coinCount);
    coinInstanced.visible = false;
    coinInstanced.frustumCulled = false;
    scene.add(coinInstanced);

    const coinSeeds = Array.from({ length: coinCount }, () => ({
      angle: Math.random() * Math.PI * 2,
      speed: 1.5 + Math.random() * 2.2,
      vy: 1.8 + Math.random() * 2.0,
      spin: (Math.random() - 0.5) * 10,
    }));

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let frameId = 0;
    let disposed = false;
    let renderBusy = false;
    let renderDirty = false;
    let looping = false;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function requestRender() {
      if (disposed || looping) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        renderer.render(scene, camera);
        const done = () => {
          renderBusy = false;
          if (renderDirty) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    function tick(now: number) {
      if (disposed) return;
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const st = spinStateRef.current;
      let needsContinue = false;

      if (st.spinning) {
        st.elapsed += dt;
        const tNorm = Math.min(st.elapsed / st.duration, 1);
        // Smooth quintic ease-out curve
        const eased = 1 - Math.pow(1 - tNorm, 4.2);
        const prevRot = wheelGroup.rotation.z;
        const nextRot = THREE.MathUtils.lerp(st.startRot, st.endRot, eased);
        wheelGroup.rotation.z = nextRot;

        // Subtle pointer deflection as pins pass
        const velocity = Math.abs(nextRot - prevRot) / Math.max(dt, 0.001);
        const pegPhase = Math.sin(nextRot * 8);
        pointerGroup.rotation.z = THREE.MathUtils.clamp(pegPhase * Math.min(velocity * 0.02, 0.25), -0.28, 0.28);

        if (tNorm >= 1) {
          st.spinning = false;
          st.celebrateTime = 1.6;
          pointerGroup.rotation.z = 0;
          onCompleteRef.current();
        }
        needsContinue = true;
      } else if (st.celebrateTime > 0) {
        st.celebrateTime = Math.max(0, st.celebrateTime - dt);
        const age = 1.6 - st.celebrateTime;
        coinInstanced.visible = st.celebrateTime > 0;
        for (let i = 0; i < coinCount; i++) {
          const seed = coinSeeds[i];
          const px = Math.cos(seed.angle) * seed.speed * age * 0.85;
          const py = seed.vy * age - 3.6 * age * age + 0.1;
          const pz = 0.35 + Math.sin(seed.angle) * 0.5 * age;
          _vec3.set(px, py, pz);
          _quat.setFromEuler(new THREE.Euler(age * seed.spin, age * 4, age * seed.spin * 0.5));
          const s = st.celebrateTime > 0.3 ? 1 : st.celebrateTime / 0.3;
          _scale.set(s, s, s);
          _mat4.compose(_vec3, _quat, _scale);
          coinInstanced.setMatrixAt(i, _mat4);
        }
        coinInstanced.instanceMatrix.needsUpdate = true;
        needsContinue = st.celebrateTime > 0;
      } else {
        // Gentle idle tilt shimmer
        coinInstanced.visible = false;
      }

      renderer.render(scene, camera);

      if (needsContinue) {
        if (isSoftwareGl) afterDraw(() => tick(performance.now()));
        else frameId = requestAnimationFrame(tick);
      } else {
        looping = false;
      }
    }

    function ensureLoop() {
      if (looping || disposed) return;
      looping = true;
      lastTime = performance.now();
      frameId = requestAnimationFrame(tick);
    }

    sceneRefs.current = { scene, renderer, wheelGroup, requestRender, ensureLoop };
    requestRender();

    const handleResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || 360;
      const h = container.clientHeight || 340;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    window.addEventListener('resize', handleResize);

    return () => {
      disposed = true;
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      faceTex.dispose();
      shadowTex.dispose();
      baseGeo.dispose();
      baseTrimGeo.dispose();
      neckGeo.dispose();
      shadowPlaneGeo.dispose();
      drumGeo.dispose();
      outerRimGeo.dispose();
      faceGeo.dispose();
      pinGeo.dispose();
      hubRingGeo.dispose();
      hubCapGeo.dispose();
      pointerGeo.dispose();
      coinGeo.dispose();
      brushedGoldMat.dispose();
      crimsonMetalMat.dispose();
      darkStandMat.dispose();
      shadowPlaneMat.dispose();
      faceMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [segments]);

  return (
    <div
      ref={mountRef}
      className="w-full h-[320px] sm:h-[360px] relative select-none overflow-hidden rounded-3xl"
      aria-label="3D Lucky Spin Wheel"
    />
  );
};
