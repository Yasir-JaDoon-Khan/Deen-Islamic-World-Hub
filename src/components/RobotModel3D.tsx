import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import robotFallbackImg from '../assets/images/ai_robot_companion_1798548144013.jpg';

export type RobotState = 'idle' | 'listening' | 'thinking' | 'speaking';

interface RobotModel3DProps {
  state: RobotState;
  inputLevel?: number;
  darkMode?: boolean;
  className?: string;
}

const STATE_ACCENT: Record<RobotState, number> = {
  idle: 0x3b82f6,
  listening: 0xef4444,
  thinking: 0x6366f1,
  speaking: 0x2563eb,
};

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 8, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(15, 23, 42, 0.34)');
    grad.addColorStop(0.5, 'rgba(15, 23, 42, 0.14)');
    grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCeramicTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0, '#f8fafc');
    grad.addColorStop(0.55, '#eef2f6');
    grad.addColorStop(1, '#dde5ef');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    for (let i = 0; i < 180; i += 1) {
      const x = (i * 73) % size;
      const y = (i * 137) % size;
      ctx.fillRect(x, y, 2, 2);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function hasWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

export const RobotModel3D: React.FC<RobotModel3DProps> = ({
  state,
  inputLevel = 0,
  darkMode = false,
  className = '',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef<RobotState>(state);
  const levelRef = useRef<number>(inputLevel);
  const darkRef = useRef<boolean>(darkMode);
  const [fallback, setFallback] = useState<boolean>(() => !hasWebGL());

  stateRef.current = state;
  levelRef.current = inputLevel;
  darkRef.current = darkMode;

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount || fallback) return;

    const isSoftwareGl = detectSoftwareGl();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setFallback(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    mount.appendChild(renderer.domElement);

    const width = Math.max(mount.clientWidth, 240);
    const height = Math.max(mount.clientHeight, 240);
    renderer.setSize(width, height, false);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 40);
    camera.position.set(0, 1.56, 6.25);
    camera.lookAt(0, 1.24, 0);

    // 3-point warm/cool studio lighting rig
    const hemi = new THREE.HemisphereLight(0xeef4ff, 0xcbd5e1, 1.15);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff7eb, 1.85);
    keyLight.position.set(3.8, 5.6, 4.4);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 16;
    const d = 2.6;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x60a5fa, 1.25);
    rimLight.position.set(-3.4, 3.2, -3.5);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0xdbeafe, 0.7);
    fillLight.position.set(-3.6, 1.8, 3.2);
    scene.add(fillLight);

    // Shared procedural textures & PBR materials
    const ceramicTex = createCeramicTexture();
    ceramicTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const shadowTex = createContactShadowTexture();

    const ceramicMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: ceramicTex,
      roughness: 0.3,
      metalness: 0.04,
      clearcoat: 0.52,
      clearcoatRoughness: 0.18,
    });

    const darkMetalMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.28,
      metalness: 0.78,
    });

    const brushedSilverMat = new THREE.MeshStandardMaterial({
      color: 0xdbe4ef,
      roughness: 0.22,
      metalness: 0.85,
    });

    const cobaltMat = new THREE.MeshPhysicalMaterial({
      color: 0x1d4ed8,
      roughness: 0.24,
      metalness: 0.65,
      clearcoat: 0.6,
      clearcoatRoughness: 0.15,
    });

    const visorGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0x070d1a,
      roughness: 0.08,
      metalness: 0.25,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    });

    const accentColor = new THREE.Color(STATE_ACCENT[stateRef.current]);
    const glowMat = new THREE.MeshStandardMaterial({
      color: accentColor,
      emissive: accentColor,
      emissiveIntensity: 1.55,
      roughness: 0.18,
      metalness: 0.0,
    });

    const chestGlowMat = new THREE.MeshStandardMaterial({
      color: accentColor,
      emissive: accentColor,
      emissiveIntensity: 1.35,
      roughness: 0.2,
      metalness: 0.0,
    });

    // Track geometries & materials for clean disposal
    const disposables: Array<{ dispose: () => void }> = [
      ceramicTex,
      shadowTex,
      ceramicMat,
      darkMetalMat,
      brushedSilverMat,
      cobaltMat,
      visorGlassMat,
      glowMat,
      chestGlowMat,
    ];
    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      disposables.push(g);
      return g;
    };

    // Grounded contact shadow & floating pedestal ring at y = 0
    const shadowPlane = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(3.2, 3.2)),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.85,
      })
    );
    disposables.push(shadowPlane.material as THREE.Material);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.01;
    scene.add(shadowPlane);

    const pedestalRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.86, 0.024, 16, 64)),
      brushedSilverMat
    );
    pedestalRing.rotation.x = Math.PI / 2;
    pedestalRing.position.y = 0.03;
    scene.add(pedestalRing);

    const pedestalGlow = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.76, 0.014, 14, 64)),
      chestGlowMat
    );
    pedestalGlow.rotation.x = Math.PI / 2;
    pedestalGlow.position.y = 0.032;
    scene.add(pedestalGlow);

    // Robot Root Group
    const robot = new THREE.Group();
    scene.add(robot);

    // Sculpted hovering torso via LatheGeometry
    const torsoPoints = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.28, 0.04),
      new THREE.Vector2(0.5, 0.16),
      new THREE.Vector2(0.64, 0.44),
      new THREE.Vector2(0.62, 0.72),
      new THREE.Vector2(0.46, 0.96),
      new THREE.Vector2(0.28, 1.04),
      new THREE.Vector2(0.0, 1.06),
    ];
    const bodyGroup = new THREE.Group();
    bodyGroup.position.y = 0.34;
    robot.add(bodyGroup);

    const torso = new THREE.Mesh(trackGeo(new THREE.LatheGeometry(torsoPoints, 48)), ceramicMat);
    torso.castShadow = !isSoftwareGl;
    torso.receiveShadow = !isSoftwareGl;
    bodyGroup.add(torso);

    // Under-torso stabilizer thruster ring
    const thruster = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.27, 0.18, 0.12, 32)),
      darkMetalMat
    );
    thruster.position.y = 0.01;
    bodyGroup.add(thruster);

    const thrusterCore = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.16, 0.14, 0.05, 28)),
      chestGlowMat
    );
    thrusterCore.position.y = -0.04;
    bodyGroup.add(thrusterCore);

    // Chest recessed equalizer bezel
    const chestRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.23, 0.028, 16, 40)),
      cobaltMat
    );
    chestRing.position.set(0, 0.56, 0.59);
    bodyGroup.add(chestRing);

    const chestDisc = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(0.22, 32)),
      visorGlassMat
    );
    chestDisc.position.set(0, 0.56, 0.595);
    bodyGroup.add(chestDisc);

    // 5 live chest equalizer bars
    const eqBars: THREE.Mesh[] = [];
    const eqGeo = trackGeo(new THREE.CapsuleGeometry(0.018, 0.09, 6, 12));
    for (let i = 0; i < 5; i += 1) {
      const bar = new THREE.Mesh(eqGeo, chestGlowMat);
      bar.position.set((i - 2) * 0.068, 0.56, 0.61);
      bodyGroup.add(bar);
      eqBars.push(bar);
    }

    // Shoulders & sleek hovering flipper arms
    const armGeo = trackGeo(new THREE.CapsuleGeometry(0.13, 0.42, 10, 20));
    const shoulderTrimGeo = trackGeo(new THREE.TorusGeometry(0.135, 0.02, 10, 24));

    const leftArmGroup = new THREE.Group();
    leftArmGroup.position.set(-0.82, 0.66, 0.02);
    leftArmGroup.rotation.z = 0.22;
    const leftArm = new THREE.Mesh(armGeo, ceramicMat);
    leftArm.scale.set(0.85, 1, 1.05);
    leftArm.castShadow = !isSoftwareGl;
    const leftTrim = new THREE.Mesh(shoulderTrimGeo, cobaltMat);
    leftTrim.rotation.x = Math.PI / 2;
    leftTrim.position.y = 0.2;
    leftArmGroup.add(leftArm, leftTrim);
    bodyGroup.add(leftArmGroup);

    const rightArmGroup = new THREE.Group();
    rightArmGroup.position.set(0.82, 0.66, 0.02);
    rightArmGroup.rotation.z = -0.22;
    const rightArm = new THREE.Mesh(armGeo, ceramicMat);
    rightArm.scale.set(0.85, 1, 1.05);
    rightArm.castShadow = !isSoftwareGl;
    const rightTrim = new THREE.Mesh(shoulderTrimGeo, cobaltMat);
    rightTrim.rotation.x = Math.PI / 2;
    rightTrim.position.y = 0.2;
    rightArmGroup.add(rightArm, rightTrim);
    bodyGroup.add(rightArmGroup);

    // Subtle orbiting metallic halo ring behind robot
    const haloGroup = new THREE.Group();
    haloGroup.position.set(0, 1.1, -0.35);
    haloGroup.rotation.x = 0.38;
    const haloRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(1.18, 0.016, 12, 80)),
      brushedSilverMat
    );
    haloGroup.add(haloRing);
    const haloBead = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.048, 16, 16)), glowMat);
    haloBead.position.set(1.18, 0, 0);
    haloGroup.add(haloBead);
    bodyGroup.add(haloGroup);

    // Articulated dark anodized neck collar
    const neck = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.2, 0.24, 0.22, 32)),
      darkMetalMat
    );
    neck.position.y = 1.12;
    bodyGroup.add(neck);

    const neckAccent = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.215, 0.014, 12, 36)),
      chestGlowMat
    );
    neckAccent.rotation.x = Math.PI / 2;
    neckAccent.position.y = 1.08;
    bodyGroup.add(neckAccent);

    // Head group (rotates gently to track cursor & react while listening/speaking)
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.68, 0);
    bodyGroup.add(headGroup);

    const headShell = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.66, 48, 36)),
      ceramicMat
    );
    headShell.scale.set(1.14, 0.94, 0.96);
    headShell.castShadow = !isSoftwareGl;
    headShell.receiveShadow = !isSoftwareGl;
    headGroup.add(headShell);

    // Recessed obsidian face visor curved smoothly onto the front
    const visor = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.625, 42, 32, -Math.PI * 0.36, Math.PI * 0.72, Math.PI * 0.28, Math.PI * 0.44)),
      visorGlassMat
    );
    visor.scale.set(1.12, 0.91, 0.99);
    visor.rotation.y = Math.PI * 0.5;
    visor.position.z = 0.04;
    headGroup.add(visor);

    // Expressive front visor backing frame
    const visorFrame = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.47, 0.022, 14, 48)),
      darkMetalMat
    );
    visorFrame.scale.set(1.06, 0.72, 0.36);
    visorFrame.position.set(0, 0.02, 0.56);
    headGroup.add(visorFrame);

    // Expressive glowing eyes inside visor
    const eyeGeo = trackGeo(new THREE.CapsuleGeometry(0.072, 0.085, 8, 18));
    const leftEye = new THREE.Mesh(eyeGeo, glowMat);
    leftEye.position.set(-0.22, 0.05, 0.625);
    const rightEye = new THREE.Mesh(eyeGeo, glowMat);
    rightEye.position.set(0.22, 0.05, 0.625);
    headGroup.add(leftEye, rightEye);

    // Expressive luminous mouth voice wave (3 mini capsules)
    const mouthBars: THREE.Mesh[] = [];
    const mouthGeo = trackGeo(new THREE.CapsuleGeometry(0.018, 0.04, 6, 12));
    for (let i = 0; i < 3; i += 1) {
      const m = new THREE.Mesh(mouthGeo, glowMat);
      m.position.set((i - 1) * 0.068, -0.155, 0.625);
      headGroup.add(m);
      mouthBars.push(m);
    }

    // Dual sculpted acoustic ear cups with cobalt trim & glowing halo
    const earGeo = trackGeo(new THREE.CylinderGeometry(0.2, 0.24, 0.14, 32));
    const earRingGeo = trackGeo(new THREE.TorusGeometry(0.185, 0.022, 14, 36));
    const earGlowGeo = trackGeo(new THREE.TorusGeometry(0.135, 0.015, 12, 32));

    for (const side of [-1, 1]) {
      const earGroup = new THREE.Group();
      earGroup.position.set(side * 0.77, 0.02, -0.02);
      earGroup.rotation.z = side * (Math.PI / 2);

      const cup = new THREE.Mesh(earGeo, darkMetalMat);
      const ring = new THREE.Mesh(earRingGeo, cobaltMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = -0.065;
      const eGlow = new THREE.Mesh(earGlowGeo, glowMat);
      eGlow.rotation.x = Math.PI / 2;
      eGlow.position.y = -0.072;

      earGroup.add(cup, ring, eGlow);
      headGroup.add(earGroup);
    }

    // Sleek antenna fin on top of head with glowing orb
    const antennaGroup = new THREE.Group();
    antennaGroup.position.set(0, 0.6, -0.06);
    const stem = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.022, 0.032, 0.36, 16)),
      brushedSilverMat
    );
    stem.position.y = 0.18;
    const tip = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.062, 20, 20)), glowMat);
    tip.position.y = 0.38;
    antennaGroup.add(stem, tip);
    headGroup.add(antennaGroup);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Interactive cursor tracking + gentle drag orbit
    const pointerTarget = { x: 0, y: 0 };
    let isDragging = false;
    let dragStartX = 0;
    let dragYawTarget = 0;
    let dragYaw = 0;

    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (isDragging) {
        const dx = e.clientX - dragStartX;
        dragYawTarget = THREE.MathUtils.clamp(dx * 0.009, -0.95, 0.95);
        return;
      }
      const nx = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
      const ny = ((e.clientY - rect.top) / Math.max(rect.height, 1)) * 2 - 1;
      pointerTarget.x = THREE.MathUtils.clamp(nx, -1, 1);
      pointerTarget.y = THREE.MathUtils.clamp(ny, -1, 1);
    };
    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      dragStartX = e.clientX;
      dragYawTarget = dragYaw;
    };
    const onPointerUp = () => {
      isDragging = false;
    };
    const onPointerLeave = () => {
      isDragging = false;
      pointerTarget.x = 0;
      pointerTarget.y = 0;
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(entry.contentRect.width, 200);
      const h = Math.max(entry.contentRect.height, 200);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    });
    resizeObserver.observe(mount);

    // Pre-allocated animation helpers (zero GC inside loop)
    const _targetColor = new THREE.Color();
    let frameId = 0;
    let disposed = false;
    const startTime = performance.now();
    let lastTime = startTime;
    let nextBlink = 2.8;
    let blinkTimer = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl?.fenceSync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.08);
      lastTime = now;
      const t = (now - startTime) / 1000;
      const curState = stateRef.current;
      const lvl = Math.min(1, Math.max(0, levelRef.current));

      // Smoothly transition accent color & lighting to state + dark mode
      _targetColor.setHex(STATE_ACCENT[curState]);
      glowMat.color.lerp(_targetColor, 1 - Math.exp(-6 * dt));
      glowMat.emissive.lerp(_targetColor, 1 - Math.exp(-6 * dt));
      chestGlowMat.color.lerp(_targetColor, 1 - Math.exp(-6 * dt));
      chestGlowMat.emissive.lerp(_targetColor, 1 - Math.exp(-6 * dt));

      const targetEmissive =
        curState === 'speaking'
          ? 1.9 + Math.sin(t * 14) * 0.35
          : curState === 'listening'
            ? 1.7 + lvl * 1.1
            : curState === 'thinking'
              ? 1.4 + Math.sin(t * 5) * 0.45
              : 1.35;
      glowMat.emissiveIntensity = THREE.MathUtils.damp(glowMat.emissiveIntensity, targetEmissive, 8, dt);
      chestGlowMat.emissiveIntensity = THREE.MathUtils.damp(
        chestGlowMat.emissiveIntensity,
        targetEmissive * 0.9,
        8,
        dt
      );

      hemi.intensity = THREE.MathUtils.damp(hemi.intensity, darkRef.current ? 0.95 : 1.18, 5, dt);

      // Gentle hover float
      const bobSpeed = curState === 'speaking' ? 2.6 : curState === 'listening' ? 2.1 : 1.5;
      const bobAmp = curState === 'speaking' ? 0.065 : 0.045;
      bodyGroup.position.y = 0.34 + Math.sin(t * bobSpeed) * bobAmp;

      // Ground contact shadow gently responds to hover height
      shadowPlane.scale.setScalar(1 - Math.sin(t * bobSpeed) * 0.06);

      // Orbiting halo ring rotation
      haloGroup.rotation.z = t * (curState === 'thinking' ? 0.95 : 0.25);

      // User drag rotation damping
      if (!isDragging) {
        dragYawTarget = THREE.MathUtils.damp(dragYawTarget, 0, 2.2, dt);
      }
      dragYaw = THREE.MathUtils.damp(dragYaw, dragYawTarget, 7, dt);
      robot.rotation.y = dragYaw;

      // Head gaze & expressive tilt
      let targetHeadYaw = pointerTarget.x * 0.26;
      let targetHeadPitch = pointerTarget.y * 0.14;
      let targetHeadRoll = 0;

      if (curState === 'thinking') {
        targetHeadYaw = Math.sin(t * 2.1) * 0.22;
        targetHeadPitch = -0.1 + Math.cos(t * 1.4) * 0.05;
        targetHeadRoll = 0.09;
      } else if (curState === 'listening') {
        targetHeadPitch = -0.05 + lvl * 0.04;
        targetHeadRoll = -0.04;
      } else if (curState === 'speaking') {
        targetHeadYaw += Math.sin(t * 3.1) * 0.06;
        targetHeadPitch += Math.sin(t * 6.4) * 0.035;
      }

      headGroup.rotation.y = THREE.MathUtils.damp(headGroup.rotation.y, targetHeadYaw, 5, dt);
      headGroup.rotation.x = THREE.MathUtils.damp(headGroup.rotation.x, targetHeadPitch, 5, dt);
      headGroup.rotation.z = THREE.MathUtils.damp(headGroup.rotation.z, targetHeadRoll, 5, dt);

      // Blinking animation
      if (t >= nextBlink) {
        blinkTimer = 0.16;
        nextBlink = t + 2.8 + Math.random() * 3.2;
      }
      if (blinkTimer > 0) blinkTimer = Math.max(0, blinkTimer - dt);
      const blinkScaleY = blinkTimer > 0 ? Math.max(0.12, Math.abs(blinkTimer - 0.08) / 0.08) : 1;
      const eyeOpenTarget = curState === 'listening' ? 1.12 : curState === 'thinking' ? 0.85 : 1;
      leftEye.scale.y = THREE.MathUtils.damp(leftEye.scale.y, blinkScaleY * eyeOpenTarget, 18, dt);
      rightEye.scale.y = THREE.MathUtils.damp(rightEye.scale.y, blinkScaleY * eyeOpenTarget, 18, dt);

      // Eye subtle drift while thinking
      const eyeOffsetX = curState === 'thinking' ? Math.sin(t * 2.8) * 0.045 : 0;
      leftEye.position.x = -0.22 + eyeOffsetX;
      rightEye.position.x = 0.22 + eyeOffsetX;

      // Mouth waveform bars react to speech or live microphone level
      for (let i = 0; i < mouthBars.length; i += 1) {
        const centerWeight = i === 1 ? 1.0 : 0.7;
        let mScale = 0.45;
        if (curState === 'speaking') {
          mScale = 0.65 + Math.abs(Math.sin(t * 14 + i * 1.1)) * 1.35 * centerWeight;
        } else if (curState === 'listening') {
          mScale = 0.55 + Math.max(lvl * 1.7, Math.abs(Math.sin(t * 6 + i)) * 0.2) * centerWeight;
        } else if (curState === 'thinking') {
          mScale = 0.5 + Math.abs(Math.sin(t * 4.5 + i * 0.9)) * 0.45;
        }
        mouthBars[i].scale.y = THREE.MathUtils.damp(mouthBars[i].scale.y, mScale, 14, dt);
      }

      // Chest equalizer bars
      for (let i = 0; i < eqBars.length; i += 1) {
        const dist = 1 - Math.abs(i - 2) * 0.22;
        let eqScale = 0.35 + Math.abs(Math.sin(t * 2.2 + i * 0.7)) * 0.22;
        if (curState === 'speaking') {
          eqScale = 0.5 + Math.abs(Math.sin(t * 12 + i * 0.85)) * 1.1 * dist;
        } else if (curState === 'listening') {
          eqScale = 0.4 + Math.max(lvl * 1.45 * dist, Math.abs(Math.sin(t * 7 + i)) * 0.25);
        } else if (curState === 'thinking') {
          eqScale = 0.4 + Math.abs(Math.sin(t * 5 - i * 0.65)) * 0.65;
        }
        eqBars[i].scale.y = THREE.MathUtils.damp(eqBars[i].scale.y, eqScale, 14, dt);
      }

      // Arms hover & gesture gently
      const armWave = curState === 'speaking' ? Math.sin(t * 4.2) * 0.14 : Math.sin(t * 1.8) * 0.04;
      leftArmGroup.position.y = 0.66 + Math.sin(t * bobSpeed + 0.6) * 0.03;
      rightArmGroup.position.y = 0.66 + Math.sin(t * bobSpeed + 0.6) * 0.03;
      leftArmGroup.rotation.z = 0.22 + armWave;
      rightArmGroup.rotation.z = -0.22 - armWave;
      antennaGroup.rotation.z = Math.sin(t * 2.4) * 0.06;

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      disposables.forEach((d) => d.dispose());
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, [fallback]);

  if (fallback) {
    return (
      <div
        className={`relative w-64 h-64 sm:w-80 sm:h-80 rounded-full overflow-hidden border border-[#0F172A]/10 dark:border-white/15 bg-[#E2E8F0] dark:bg-[#1C263F] shadow-lg mx-auto ${className}`}
      >
        <img
          src={robotFallbackImg}
          alt="Friendly ceramic AI English speaking robot"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      aria-label="Interactive 3D AI English speaking robot model"
      className={`relative w-full h-[215px] sm:h-[295px] md:h-[330px] select-none cursor-grab active:cursor-grabbing ${className}`}
    />
  );
};
