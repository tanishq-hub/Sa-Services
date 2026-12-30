import { type KeyboardEvent, type RefObject, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

interface RobotHeroCanvasProps {
  heroRef: RefObject<HTMLElement | null>;
  onRobotClick: () => void;
}

const MAX_YAW_RAD = THREE.MathUtils.degToRad(25);
const MAX_PITCH_RAD = THREE.MathUtils.degToRad(15);
const EYE_OFFSET_X = 0.068;
const EYE_OFFSET_Y = 0.042;
const DAMPING_HEAD = 7.5;
const DAMPING_EYES = 12.0;

function createGroundShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      size * 0.06,
      size / 2,
      size / 2,
      size * 0.48,
    );
    grad.addColorStop(0, 'rgba(33, 33, 33, 0.14)');
    grad.addColorStop(0.55, 'rgba(33, 33, 33, 0.05)');
    grad.addColorStop(1, 'rgba(33, 33, 33, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

export function StaticRobotFallback({ portrait = false }: { portrait?: boolean }) {
  return (
    <svg
      viewBox={portrait ? '48 10 144 144' : '0 0 240 260'}
      className={portrait ? 'w-full h-full' : 'w-full h-full p-4'}
      role="img"
      aria-label="SA Services Financial Assistant Robot"
    >
      <ellipse cx="120" cy="236" rx="56" ry="12" fill="rgba(33,33,33,0.1)" />
      <rect x="76" y="136" width="88" height="72" rx="22" fill="#F5F5F5" stroke="#E1E1E1" strokeWidth="2" />
      <rect x="98" y="156" width="44" height="22" rx="8" fill="#212121" />
      <rect x="108" y="164" width="24" height="5" rx="2.5" fill="#6CE3A3" />
      <rect x="52" y="144" width="18" height="46" rx="9" fill="#E8ECEA" stroke="#E1E1E1" strokeWidth="1.5" />
      <rect x="170" y="144" width="18" height="46" rx="9" fill="#E8ECEA" stroke="#E1E1E1" strokeWidth="1.5" />
      <rect x="108" y="118" width="24" height="22" rx="6" fill="#212121" />
      <rect x="64" y="42" width="112" height="82" rx="30" fill="#F5F5F5" stroke="#E1E1E1" strokeWidth="2" />
      <rect x="76" y="58" width="88" height="50" rx="18" fill="#141816" />
      <rect x="94" y="72" width="14" height="22" rx="7" fill="#6CE3A3" />
      <rect x="132" y="72" width="14" height="22" rx="7" fill="#6CE3A3" />
    </svg>
  );
}

export function RobotHeroCanvas({ heroRef, onRobotClick }: RobotHeroCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const onRobotClickRef = useRef(onRobotClick);
  const [isHoveringRobot, setIsHoveringRobot] = useState(false);
  const [webglUnsupported, setWebglUnsupported] = useState(false);

  useEffect(() => {
    onRobotClickRef.current = onRobotClick;
  }, [onRobotClick]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    let animationFrameId = 0;

    // Detect WebGL capability
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglUnsupported(true);
      return;
    }

    const coarsePointerQuery = window.matchMedia('(pointer: coarse)');
    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let isTouchDevice = coarsePointerQuery.matches;
    let prefersReducedMotion = reducedMotionQuery.matches;

    const handlePointerMediaChange = (event: MediaQueryListEvent) => {
      isTouchDevice = event.matches;
      if (isTouchDevice) {
        targetNx = 0;
        targetNy = 0;
      }
    };
    const handleMotionChange = (event: MediaQueryListEvent) => {
      prefersReducedMotion = event.matches;
      if (prefersReducedMotion) {
        targetNx = 0;
        targetNy = 0;
      }
    };

    coarsePointerQuery.addEventListener('change', handlePointerMediaChange);
    reducedMotionQuery.addEventListener('change', handleMotionChange);

    // Scene & Camera
    const scene = new THREE.Scene();
    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);
    const camera = new THREE.PerspectiveCamera(31, width / height, 0.1, 50);
    camera.position.set(0, -0.02, 4.55);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    // Studio environment reflections
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRenderTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envRenderTarget.texture;
    roomEnv.dispose();

    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xdbe2df, 0.95);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.75);
    keyLight.position.set(2.6, 3.4, 3.8);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xe6f2ec, 1.15);
    rimLight.position.set(-2.8, 2.2, -2.5);
    scene.add(rimLight);

    const mintEyeGlowLight = new THREE.PointLight(0x6ce3a3, 0.45, 1.6);
    mintEyeGlowLight.position.set(0, 0.65, 0.72);
    scene.add(mintEyeGlowLight);

    const shadowTexture = createGroundShadowTexture();
    const shadowMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.75, 0.85),
      new THREE.MeshBasicMaterial({
        map: shadowTexture,
        transparent: true,
        depthWrite: false,
      }),
    );
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.set(0, -1.26, 0);
    scene.add(shadowMesh);

    let robotRoot: THREE.Object3D | null = null;
    let robotHead: THREE.Object3D | null = null;
    let leftEye: THREE.Object3D | null = null;
    let rightEye: THREE.Object3D | null = null;
    let eyeMaterial: THREE.MeshStandardMaterial | null = null;
    const leftEyeRest = new THREE.Vector3(-0.21, 0.44, 0.52);
    const rightEyeRest = new THREE.Vector3(0.21, 0.44, 0.52);

    const loader = new GLTFLoader();
    loader.load(
      '/models/sa-robot.glb',
      (gltf) => {
        if (disposed) return;
        robotRoot = gltf.scene;
        robotRoot.position.set(0, 0, 0);
        scene.add(robotRoot);

        robotHead = robotRoot.getObjectByName('RobotHead') ?? null;
        leftEye = robotRoot.getObjectByName('LeftEye') ?? null;
        rightEye = robotRoot.getObjectByName('RightEye') ?? null;

        if (leftEye) {
          leftEyeRest.copy(leftEye.position);
          if (leftEye instanceof THREE.Mesh && leftEye.material instanceof THREE.MeshStandardMaterial) {
            eyeMaterial = leftEye.material;
          }
        }
        if (rightEye) rightEyeRest.copy(rightEye.position);
        renderer.render(scene, camera);
      },
      undefined,
      () => {
        if (!disposed) setWebglUnsupported(true);
      },
    );

    let targetNx = 0;
    let targetNy = 0;
    let currentHeadYaw = 0;
    let currentHeadPitch = 0;
    let currentEyeX = 0;
    let currentEyeY = 0;
    let hoverBoost = 0;
    let isPointerHovering = false;
    let isInViewport = true;
    let ackRemaining = 0;

    let nextBlinkAt = 2.6;
    let blinkElapsed = -1;
    let isDoubleBlinkPending = false;
    const BLINK_DURATION = 0.15;

    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();

    const updateHitState = (clientX: number, clientY: number): boolean => {
      if (!robotRoot) return false;
      const rect = renderer.domElement.getBoundingClientRect();
      if (
        clientX < rect.left ||
        clientX > rect.right ||
        clientY < rect.top ||
        clientY > rect.bottom
      ) {
        return false;
      }
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      return raycaster.intersectObject(robotRoot, true).length > 0;
    };

    const handleHeroPointerMove = (event: PointerEvent) => {
      if (isTouchDevice || prefersReducedMotion || event.pointerType === 'touch') return;
      const heroEl = heroRef.current;
      if (!heroEl) return;

      const heroRect = heroEl.getBoundingClientRect();
      const canvasRect = renderer.domElement.getBoundingClientRect();

      const originX = canvasRect.left + canvasRect.width / 2;
      const originY = canvasRect.top + canvasRect.height * 0.42;

      const halfWidth = Math.max(heroRect.width * 0.45, 160);
      const halfHeight = Math.max(heroRect.height * 0.52, 160);

      targetNx = THREE.MathUtils.clamp((event.clientX - originX) / halfWidth, -1, 1);
      targetNy = THREE.MathUtils.clamp((originY - event.clientY) / halfHeight, -1, 1);

      const hovering = updateHitState(event.clientX, event.clientY);
      isPointerHovering = hovering;
      setIsHoveringRobot((prev) => (prev !== hovering ? hovering : prev));
    };

    const handleHeroPointerLeave = () => {
      targetNx = 0;
      targetNy = 0;
      isPointerHovering = false;
      setIsHoveringRobot(false);
    };

    const handleCanvasClick = (event: MouseEvent) => {
      if (!robotRoot) return;
      if (updateHitState(event.clientX, event.clientY)) {
        ackRemaining = 0.34;
        onRobotClickRef.current();
      }
    };

    const heroEl = heroRef.current;
    if (heroEl) {
      heroEl.addEventListener('pointermove', handleHeroPointerMove, { passive: true });
      heroEl.addEventListener('pointerleave', handleHeroPointerLeave);
    }
    renderer.domElement.addEventListener('click', handleCanvasClick);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const nextWidth = Math.max(Math.round(entry.contentRect.width), 1);
      const nextHeight = Math.max(Math.round(entry.contentRect.height), 1);
      camera.aspect = nextWidth / nextHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(nextWidth, nextHeight, false);
    });
    resizeObserver.observe(container);

    // Pause rendering when hero robot leaves viewport
    let lastTime = performance.now();
    let elapsed = 0;

    const animate = (now: number) => {
      if (disposed || !isInViewport) {
        animationFrameId = 0;
        return;
      }
      animationFrameId = requestAnimationFrame(animate);

      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      elapsed += dt;

      const hoverAlpha = 1 - Math.exp(-8 * dt);
      hoverBoost += ((isPointerHovering ? 1 : 0) - hoverBoost) * hoverAlpha;

      if (ackRemaining > 0) {
        ackRemaining = Math.max(0, ackRemaining - dt);
      }
      const ackWave = ackRemaining > 0 ? Math.sin((ackRemaining / 0.34) * Math.PI) : 0;

      const floatWave = prefersReducedMotion ? 0 : Math.sin(elapsed * 1.55);
      if (robotRoot) {
        robotRoot.position.y = floatWave * 0.055 + hoverBoost * 0.025 + ackWave * 0.035;
        const friendlyScale = 1 + hoverBoost * 0.025 + ackWave * 0.025;
        robotRoot.scale.set(friendlyScale, friendlyScale, friendlyScale);
      }

      const shadowScale = 1 - floatWave * 0.06;
      shadowMesh.scale.set(shadowScale, shadowScale, 1);
      (shadowMesh.material as THREE.MeshBasicMaterial).opacity = 0.92 - floatWave * 0.1;

      const trackingEnabled = !isTouchDevice && !prefersReducedMotion;
      const desiredYaw = trackingEnabled ? targetNx * MAX_YAW_RAD : 0;
      const desiredPitch = (trackingEnabled ? -targetNy * MAX_PITCH_RAD : 0) + ackWave * 0.15;
      const desiredEyeX = trackingEnabled ? targetNx * EYE_OFFSET_X : 0;
      const desiredEyeY = trackingEnabled ? targetNy * EYE_OFFSET_Y : 0;

      const headAlpha = 1 - Math.exp(-DAMPING_HEAD * dt);
      const eyeAlpha = 1 - Math.exp(-DAMPING_EYES * dt);

      currentHeadYaw += (desiredYaw - currentHeadYaw) * headAlpha;
      currentHeadPitch += (desiredPitch - currentHeadPitch) * headAlpha;
      currentEyeX += (desiredEyeX - currentEyeX) * eyeAlpha;
      currentEyeY += (desiredEyeY - currentEyeY) * eyeAlpha;

      if (robotHead) {
        robotHead.rotation.order = 'YXZ';
        robotHead.rotation.y = currentHeadYaw;
        robotHead.rotation.x = currentHeadPitch;
        robotHead.rotation.z = hoverBoost * 0.04;
      }

      if (eyeMaterial) {
        eyeMaterial.emissiveIntensity = 2.1 + hoverBoost * 0.65 + ackWave * 0.9;
      }

      let eyeScaleY = 1;
      if (!prefersReducedMotion) {
        if (blinkElapsed < 0 && elapsed >= nextBlinkAt) {
          blinkElapsed = 0;
        }
        if (blinkElapsed >= 0) {
          blinkElapsed += dt;
          const t = blinkElapsed / BLINK_DURATION;
          if (t >= 1) {
            blinkElapsed = -1;
            eyeScaleY = 1;
            if (isDoubleBlinkPending) {
              isDoubleBlinkPending = false;
              nextBlinkAt = elapsed + 0.18;
            } else {
              isDoubleBlinkPending = Math.random() < 0.22;
              nextBlinkAt = elapsed + 3.0 + Math.random() * 2.6;
            }
          } else {
            eyeScaleY = 1 - 0.92 * Math.sin(t * Math.PI);
          }
        }
      }

      if (leftEye) {
        leftEye.position.set(
          leftEyeRest.x + currentEyeX,
          leftEyeRest.y + currentEyeY,
          leftEyeRest.z,
        );
        leftEye.scale.set(1, eyeScaleY, 1);
      }

      if (rightEye) {
        rightEye.position.set(
          rightEyeRest.x + currentEyeX,
          rightEyeRest.y + currentEyeY,
          rightEyeRest.z,
        );
        rightEye.scale.set(1, eyeScaleY, 1);
      }

      renderer.render(scene, camera);
    };

    const startLoop = () => {
      if (!disposed && isInViewport && animationFrameId === 0) {
        lastTime = performance.now();
        animationFrameId = requestAnimationFrame(animate);
      }
    };

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        isInViewport = entry.isIntersecting;
        if (isInViewport) {
          startLoop();
        } else if (animationFrameId !== 0) {
          cancelAnimationFrame(animationFrameId);
          animationFrameId = 0;
        }
      },
      { threshold: 0.05 },
    );
    intersectionObserver.observe(container);

    startLoop();

    return () => {
      disposed = true;
      cancelAnimationFrame(animationFrameId);
      intersectionObserver.disconnect();
      resizeObserver.disconnect();
      coarsePointerQuery.removeEventListener('change', handlePointerMediaChange);
      reducedMotionQuery.removeEventListener('change', handleMotionChange);
      if (heroEl) {
        heroEl.removeEventListener('pointermove', handleHeroPointerMove);
        heroEl.removeEventListener('pointerleave', handleHeroPointerLeave);
      }
      renderer.domElement.removeEventListener('click', handleCanvasClick);

      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((mat) => mat.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });

      shadowTexture.dispose();
      envRenderTarget.dispose();
      pmremGenerator.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [heroRef]);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onRobotClick();
    }
  };

  if (webglUnsupported) {
    return (
      <button
        type="button"
        onClick={onRobotClick}
        aria-label="SA Services financial assistant robot — click to open chat"
        className="w-64 sm:w-72 md:w-[330px] lg:w-[345px] h-[270px] sm:h-[300px] md:h-[345px] lg:h-[365px] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-mint-deep rounded-2xl"
      >
        <StaticRobotFallback />
      </button>
    );
  }

  return (
    <div
      ref={containerRef}
      role="button"
      tabIndex={0}
      aria-label="Interactive 3D SA Services financial assistant robot — click to open chat"
      title="Click to speak with SA Financial Assistant"
      onKeyDown={handleKeyDown}
      className={`w-64 sm:w-72 md:w-[330px] lg:w-[345px] h-[270px] sm:h-[300px] md:h-[345px] lg:h-[365px] select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-mint-deep rounded-2xl ${
        isHoveringRobot ? 'cursor-pointer' : 'cursor-default'
      }`}
    />
  );
}
