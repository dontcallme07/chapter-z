import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Flame, Wind } from 'lucide-react';
import { audioEngine } from '../utils/audioEngine';

function createButtercreamTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#F7F1E5';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle organic palette-knife frosting swirls
  for (let y = 0; y < 512; y += 6) {
    ctx.strokeStyle = y % 12 === 0 ? 'rgba(232,220,198,0.42)' : 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let x = 0; x <= 512; x += 16) {
      const wave = Math.sin(x * 0.04 + y * 0.08) * 2.2;
      if (x === 0) ctx.moveTo(x, y + wave);
      else ctx.lineTo(x, y + wave);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createGlowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  grad.addColorStop(0, 'rgba(255, 244, 195, 1)');
  grad.addColorStop(0.28, 'rgba(255, 190, 82, 0.72)');
  grad.addColorStop(0.65, 'rgba(255, 120, 20, 0.22)');
  grad.addColorStop(1, 'rgba(255, 100, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface CandleRuntime {
  outerFlame: THREE.Mesh;
  innerFlame: THREE.Mesh;
  halo: THREE.Sprite;
  light: THREE.PointLight;
  wickPos: THREE.Vector3;
  phase: number;
}

interface SmokeWisp {
  sprite: THREE.Sprite;
  velocity: THREE.Vector3;
  age: number;
  maxAge: number;
}

export const BirthdayCakeSection: React.FC = () => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [candlesLit, setCandlesLit] = useState(true);
  const [webglFailed, setWebglFailed] = useState(false);

  const candlesLitRef = useRef(true);
  const smokeTriggerRef = useRef(false);

  useEffect(() => {
    candlesLitRef.current = candlesLit;
  }, [candlesLit]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const width = container.clientWidth || 720;
    const height = container.clientHeight || 480;

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 50);
    camera.position.set(0, 3.6, 6.4);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.enableZoom = false; // Never hijack vertical page scrolling
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minPolarAngle = Math.PI * 0.22;
    controls.maxPolarAngle = Math.PI * 0.48;
    controls.target.set(0, 1.35, 0);
    controls.update();

    // 3-Point Studio Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xd9e8ec, 0x261d15, 0.75);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1d6, 1.35);
    keyLight.position.set(4.5, 6.5, 4.5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -4;
    keyLight.shadow.camera.right = 4;
    keyLight.shadow.camera.top = 4;
    keyLight.shadow.camera.bottom = -4;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x9bc4cc, 0.65);
    rimLight.position.set(-4.5, 3.5, -4);
    scene.add(rimLight);

    // Textures & Materials
    const frostingTex = createButtercreamTexture();
    frostingTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const glowTex = createGlowTexture();

    const goldMaterial = new THREE.MeshStandardMaterial({
      color: 0xc8b273,
      metalness: 0.88,
      roughness: 0.22,
    });

    const frostingMaterial = new THREE.MeshStandardMaterial({
      map: frostingTex,
      color: 0xfaf5ec,
      roughness: 0.62,
      metalness: 0.02,
    });

    const tealVelvetMaterial = new THREE.MeshStandardMaterial({
      map: frostingTex,
      color: 0x19424b,
      roughness: 0.58,
      metalness: 0.05,
    });

    const ganacheMaterial = new THREE.MeshStandardMaterial({
      color: 0x4b2b1f,
      roughness: 0.26,
      metalness: 0.06,
    });

    const cakeGroup = new THREE.Group();
    scene.add(cakeGroup);

    // Ground Contact Shadow Disc
    const shadowPlane = new THREE.Mesh(
      new THREE.CircleGeometry(2.6, 48),
      new THREE.MeshBasicMaterial({
        color: 0x000000,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
      })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -0.01;
    scene.add(shadowPlane);

    // 1. Brushed Brass Pedestal Cake Stand (LatheGeometry)
    const standProfile = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(1.05, 0.0),
      new THREE.Vector2(1.02, 0.08),
      new THREE.Vector2(0.38, 0.22),
      new THREE.Vector2(0.24, 0.52),
      new THREE.Vector2(0.32, 0.72),
      new THREE.Vector2(2.05, 0.78),
      new THREE.Vector2(2.12, 0.88),
      new THREE.Vector2(1.98, 0.9),
      new THREE.Vector2(0.0, 0.88),
    ];
    const standGeo = new THREE.LatheGeometry(standProfile, 64);
    const standMesh = new THREE.Mesh(standGeo, goldMaterial);
    standMesh.castShadow = true;
    standMesh.receiveShadow = true;
    cakeGroup.add(standMesh);

    // 2. Bottom Cake Tier (Deep Teal Velvet Frosting)
    const tier1 = new THREE.Mesh(
      new THREE.CylinderGeometry(1.68, 1.72, 0.86, 64),
      tealVelvetMaterial
    );
    tier1.position.y = 1.31;
    tier1.castShadow = true;
    tier1.receiveShadow = true;
    cakeGroup.add(tier1);

    // Top Ganache Rim on Bottom Tier
    const tier1Top = new THREE.Mesh(
      new THREE.CylinderGeometry(1.7, 1.7, 0.08, 64),
      ganacheMaterial
    );
    tier1Top.position.y = 1.74;
    cakeGroup.add(tier1Top);

    // 3. Top Cake Tier (Ivory Buttercream)
    const tier2 = new THREE.Mesh(
      new THREE.CylinderGeometry(1.16, 1.2, 0.78, 64),
      frostingMaterial
    );
    tier2.position.y = 2.15;
    tier2.castShadow = true;
    tier2.receiveShadow = true;
    cakeGroup.add(tier2);

    // Smooth Top Frosting Crown
    const tier2Cap = new THREE.Mesh(
      new THREE.CylinderGeometry(1.18, 1.18, 0.05, 64),
      ganacheMaterial
    );
    tier2Cap.position.y = 2.54;
    cakeGroup.add(tier2Cap);

    // 4. Instanced Gold Pearl Piping Around Both Tiers
    const pearlGeo = new THREE.SphereGeometry(0.055, 16, 12);
    const tier1Pearls = 36;
    const tier2Pearls = 26;
    const totalPearls = tier1Pearls + tier2Pearls;
    const pearlsMesh = new THREE.InstancedMesh(pearlGeo, goldMaterial, totalPearls);
    const dummy = new THREE.Object3D();

    let pIdx = 0;
    for (let i = 0; i < tier1Pearls; i++) {
      const a = (i / tier1Pearls) * Math.PI * 2;
      dummy.position.set(Math.cos(a) * 1.72, 0.92, Math.sin(a) * 1.72);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      pearlsMesh.setMatrixAt(pIdx++, dummy.matrix);
    }
    for (let i = 0; i < tier2Pearls; i++) {
      const a = (i / tier2Pearls) * Math.PI * 2;
      dummy.position.set(Math.cos(a) * 1.2, 1.8, Math.sin(a) * 1.2);
      dummy.scale.setScalar(0.88);
      dummy.updateMatrix();
      pearlsMesh.setMatrixAt(pIdx++, dummy.matrix);
    }
    pearlsMesh.computeBoundingSphere();
    cakeGroup.add(pearlsMesh);

    // 5. Five Sculpted Candles + Interactive Flames + Glows
    const candleGeo = new THREE.CylinderGeometry(0.055, 0.058, 0.62, 24);
    const wickGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.09, 8);
    const outerFlameGeo = new THREE.SphereGeometry(0.055, 16, 16);
    outerFlameGeo.scale(0.65, 1.85, 0.65);
    const innerFlameGeo = new THREE.SphereGeometry(0.032, 12, 12);
    innerFlameGeo.scale(0.6, 1.6, 0.6);

    const candleWaxColors = [0xfdf8ec, 0xe8d59e, 0xfdf8ec, 0xe8d59e, 0xfdf8ec];
    const wickMat = new THREE.MeshBasicMaterial({ color: 0x1b1918 });
    const outerFlameMat = new THREE.MeshBasicMaterial({
      color: 0xff9a24,
      transparent: true,
      opacity: 0.92,
    });
    const innerFlameMat = new THREE.MeshBasicMaterial({
      color: 0xfff8d4,
    });

    const candles: CandleRuntime[] = [];
    const candleRadius = 0.66;
    const candleCount = 5;

    for (let i = 0; i < candleCount; i++) {
      const angle = (i / candleCount) * Math.PI * 2 - Math.PI / 2;
      const cx = Math.cos(angle) * candleRadius;
      const cz = Math.sin(angle) * candleRadius;
      const baseTopY = 2.56;

      const waxMat = new THREE.MeshStandardMaterial({
        color: candleWaxColors[i],
        roughness: 0.42,
        metalness: 0.02,
      });

      const candleMesh = new THREE.Mesh(candleGeo, waxMat);
      candleMesh.position.set(cx, baseTopY + 0.31, cz);
      candleMesh.castShadow = true;
      cakeGroup.add(candleMesh);

      const wickMesh = new THREE.Mesh(wickGeo, wickMat);
      wickMesh.position.set(cx, baseTopY + 0.65, cz);
      cakeGroup.add(wickMesh);

      const flameY = baseTopY + 0.76;
      const outerFlame = new THREE.Mesh(outerFlameGeo, outerFlameMat);
      outerFlame.position.set(cx, flameY, cz);
      cakeGroup.add(outerFlame);

      const innerFlame = new THREE.Mesh(innerFlameGeo, innerFlameMat);
      innerFlame.position.set(cx, flameY - 0.02, cz);
      cakeGroup.add(innerFlame);

      const haloMat = new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xffb84d,
        transparent: true,
        opacity: 0.8,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const halo = new THREE.Sprite(haloMat);
      halo.position.set(cx, flameY + 0.02, cz);
      halo.scale.set(0.65, 0.78, 1);
      cakeGroup.add(halo);

      const candleLight = new THREE.PointLight(0xffb554, 0.9, 4.5, 2);
      candleLight.position.set(cx, flameY + 0.08, cz);
      cakeGroup.add(candleLight);

      candles.push({
        outerFlame,
        innerFlame,
        halo,
        light: candleLight,
        wickPos: new THREE.Vector3(cx, baseTopY + 0.7, cz),
        phase: i * 1.37,
      });
    }

    // Smoke particle pool for blow-out animation
    const smokeWisps: SmokeWisp[] = [];
    const spawnSmokeBurst = () => {
      candles.forEach((c) => {
        for (let k = 0; k < 5; k++) {
          const mat = new THREE.SpriteMaterial({
            map: glowTex,
            color: 0xcbd5e1,
            transparent: true,
            opacity: 0.42,
            depthWrite: false,
          });
          const sprite = new THREE.Sprite(mat);
          sprite.position.copy(c.wickPos);
          sprite.position.y += k * 0.05;
          sprite.scale.setScalar(0.14 + k * 0.03);
          cakeGroup.add(sprite);
          smokeWisps.push({
            sprite,
            velocity: new THREE.Vector3(
              (Math.random() - 0.5) * 0.18,
              0.42 + Math.random() * 0.25,
              (Math.random() - 0.5) * 0.18
            ),
            age: 0,
            maxAge: 1.5 + Math.random() * 0.6,
          });
        }
      });
    };

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(0.05, clock.getDelta());
      const elapsed = clock.getElapsedTime();

      // Gentle lazy Susan cake rotation
      cakeGroup.rotation.y += dt * 0.18;

      if (smokeTriggerRef.current) {
        smokeTriggerRef.current = false;
        spawnSmokeBurst();
      }

      const lit = candlesLitRef.current;

      candles.forEach((c) => {
        c.outerFlame.visible = lit;
        c.innerFlame.visible = lit;
        c.halo.visible = lit;

        if (lit) {
          const flicker =
            1 +
            Math.sin(elapsed * 14 + c.phase) * 0.11 +
            Math.cos(elapsed * 23 + c.phase * 2) * 0.06;
          c.outerFlame.scale.set(0.95 * flicker, 1.04 * flicker, 0.95 * flicker);
          c.outerFlame.rotation.z = Math.sin(elapsed * 9 + c.phase) * 0.09;
          c.innerFlame.scale.setScalar(0.95 + Math.sin(elapsed * 18 + c.phase) * 0.08);
          c.halo.scale.set(0.62 * flicker, 0.74 * flicker, 1);
          c.light.intensity = THREE.MathUtils.damp(c.light.intensity, 0.95 * flicker, 12, dt);
        } else {
          c.light.intensity = THREE.MathUtils.damp(c.light.intensity, 0, 14, dt);
        }
      });

      // Update rising smoke wisps
      for (let i = smokeWisps.length - 1; i >= 0; i--) {
        const w = smokeWisps[i];
        w.age += dt;
        const life = w.age / w.maxAge;
        if (life >= 1) {
          cakeGroup.remove(w.sprite);
          (w.sprite.material as THREE.SpriteMaterial).dispose();
          smokeWisps.splice(i, 1);
          continue;
        }
        w.sprite.position.addScaledVector(w.velocity, dt);
        w.sprite.position.x += Math.sin(elapsed * 4 + i) * 0.0025;
        w.sprite.scale.setScalar(0.15 + life * 0.45);
        (w.sprite.material as THREE.SpriteMaterial).opacity = 0.42 * (1 - life);
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    const handleResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || 720;
      const h = container.clientHeight || 480;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener('resize', handleResize);
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      controls.dispose();
      frostingTex.dispose();
      glowTex.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const handleLightCandles = () => {
    setCandlesLit(true);
    audioEngine.playCandleLight();
  };

  const handleBlowOutCandles = () => {
    if (candlesLit) {
      smokeTriggerRef.current = true;
    }
    setCandlesLit(false);
    audioEngine.playBlowOut();
  };

  return (
    <section
      id="cake"
      className="relative border-t border-white/10 bg-gradient-to-b from-[#0F1113] via-[#123138]/40 to-[#0F1113] py-24 sm:py-32"
    >
      <div className="mx-auto max-w-[1160px] px-6 sm:px-10">
        <div className="text-center">
          <p className="text-xs font-medium tracking-[0.25em] text-[#C2B280] uppercase">
            08 · Make A Wish
          </p>
          <h2 className="mt-3 font-serif text-3xl text-white sm:text-5xl">
            Birthday Cake &amp; Candles
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-sm text-[#E3E8E8]/80">
            Drag gently to inspect the 3D cake, light the candles, make your birthday
            wish, and blow them out.
          </p>
        </div>

        {/* 3D WebGL Cake Stage */}
        <div className="relative mx-auto mt-10 overflow-hidden rounded-3xl border border-white/12 bg-[radial-gradient(ellipse_at_center,_rgba(25,66,75,0.45),_rgba(15,17,19,0.95))] shadow-2xl sm:mt-12">
          {!webglFailed ? (
            <div ref={mountRef} className="mx-auto h-[320px] w-[92%] sm:h-[480px] sm:w-full" />
          ) : (
            <div className="flex h-[320px] flex-col items-center justify-center p-8 text-center sm:h-[480px]">
              <p className="font-serif text-3xl text-[#C2B280]">
                {candlesLit ? 'Candles Glowing Brightly' : 'Wishes Made'}
              </p>
            </div>
          )}

          {/* Solid Bottom Control Dock (no backdrop-blur over WebGL) */}
          <div className="border-t border-white/10 bg-[#0F1113]/95 px-5 py-5 sm:px-6">
            <div className="flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-4">
              <button
                type="button"
                onClick={handleLightCandles}
                className={`inline-flex min-h-[48px] w-full touch-manipulation items-center justify-center gap-2.5 border px-7 text-xs font-semibold tracking-[0.2em] uppercase transition-colors whitespace-nowrap sm:w-auto ${
                  candlesLit
                    ? 'border-[#C2B280] bg-[#C2B280] text-[#0F1113]'
                    : 'border-[#C2B280]/70 bg-transparent text-[#C2B280] hover:bg-[#C2B280] hover:text-[#0F1113]'
                }`}
              >
                <Flame className="h-4 w-4" />
                <span>LIGHT CANDLES</span>
              </button>

              <button
                type="button"
                onClick={handleBlowOutCandles}
                className={`inline-flex min-h-[48px] w-full touch-manipulation items-center justify-center gap-2.5 border px-7 text-xs font-semibold tracking-[0.2em] uppercase transition-colors whitespace-nowrap sm:w-auto ${
                  !candlesLit
                    ? 'border-white/60 bg-white/15 text-white'
                    : 'border-white/25 bg-transparent text-[#E3E8E8] hover:border-white/60 hover:text-white'
                }`}
              >
                <Wind className="h-4 w-4" />
                <span>BLOW OUT CANDLES</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
