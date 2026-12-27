import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
const V = (...x) => new T.Vector3(...x);

function dispose(root) {
  const geometries = new Set(),
    materials = new Set(),
    skins = new Set();
  root.traverse((node) => {
    if (node.geometry) geometries.add(node.geometry);
    for (const material of [node.material].flat()) if (material) materials.add(material);
    if (node.skeleton) skins.add(node.skeleton);
  });
  for (const x of [...geometries, ...materials, ...skins]) x.dispose();
}
export class Stage {
  constructor(canvas) {
    this.serial = 0;
    this.skeletonVisible = false;
    this.zoom = 1;
    this.canvas = canvas;
    const gl = (this.gl = new T.WebGLRenderer({
      canvas,
      antialias: true,
      preserveDrawingBuffer: false,
      alpha: true,
      powerPreference: 'high-performance',
    }));
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = T.PCFShadowMap;
    gl.toneMapping = T.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.05;
    this.scene = new T.Scene();
    this.camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 90);
    const scene = this.scene;
    this.size(512, 512);
    this.env = new T.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    this.lightMap = this.env.fromScene(room, 0.05);
    scene.environment = this.lightMap.texture;
    room.dispose();
    this.env.dispose();
    scene.environmentIntensity = 0.46;
    scene.add(new T.HemisphereLight(0xfff9f2, 0xc9d2fa, 0.71));
    const light = (color, power, x, y, z) => {
      const l = new T.DirectionalLight(color, power);
      l.position.set(x, y, z);
      scene.add(l, l.target);
      return l;
    };
    this.key = light(0xfff3db, 2.52, -3, 6, 3);
    this.fill = light(0xdcebff, 1.08, 4, 1.8, 3);
    this.edge = light(0xe4f6ff, 3.54, 3, 4, -3.9);
    this.soft = light(0xacc7ff, 0.63, -2.3, 1, -3);
    const key = this.key;
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.radius = 4;
    key.shadow.normalBias = 0.0025;
    key.shadow.bias = -0.00015;
    key.shadow.intensity = 0.7;
    this.plane = new T.Mesh(
      new T.PlaneGeometry(90, 90),
      new T.ShadowMaterial({ opacity: 0.25, color: 0x26416b }),
    );
    this.plane.rotation.x = -Math.PI * 0.5;
    this.plane.receiveShadow = true;
    scene.add(this.plane);
    const blob = (strength = 0.45) => {
      const mat = new T.ShaderMaterial({
        vertexShader:
          'varying vec2 p; void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:
          'varying vec2 p;uniform float strength; void main(){float a=exp(-4.6*dot(p,p));gl_FragColor=vec4(.05,.074,.115,strength*a);}',
        transparent: true,
        depthWrite: false,
        uniforms: { strength: { value: strength } },
      });
      let plane = new T.Mesh(new T.PlaneGeometry(1, 1), mat);
      plane.rotation.x = -Math.PI / 2;
      scene.add(plane);
      return plane;
    };
    this.shadows = [blob(), blob(), blob(), blob(), blob(0.14)];
  }

  size(w, h, ratio = 1) {
    this.gl.setPixelRatio(Math.min(2, ratio));
    this.gl.setSize(w, h, false);
    this.aspect = w / h;
  }
  reset() {
    this.yaw = this.home ?? 0.64;
    this.pitch = this.initialPitch ?? 0.09;
    this.zoom = 1;
  }
  bones(show) {
    this.skeletonVisible = show;
    if (this.helper) this.helper.visible = show;
  }
  setTime(t) {
    this.action.paused = false;
    this.action.enabled = true;
    this.mixer.setTime(Math.min(1, Math.max(0, t)) * this.duration);
    this.actor.updateMatrixWorld(true);
  }
  async load(data, { angle, display }) {
    const serial = ++this.serial;
    const gltf = await new GLTFLoader().parseAsync(data, '');
    if (serial !== this.serial) {
      dispose(gltf.scene);
      return false;
    }
    if (this.helper) {
      this.scene.remove(this.helper);
      this.helper.dispose();
    }
    if (this.actor) {
      this.mixer.stopAllAction();
      this.mixer.uncacheRoot(this.actor);
      this.scene.remove(this.actor);
      dispose(this.actor);
    }
    this.actor = gltf.scene;
    this.scene.add(this.actor);
    this.actor.traverse((m) => {
      if (m.isMesh) {
        m.frustumCulled = false;
        m.castShadow = true;
        m.receiveShadow = true;
      }
    });
    this.helper = new T.SkeletonHelper(this.actor);
    this.helper.visible = this.skeletonVisible;
    this.helper.material.depthTest = false;
    this.helper.renderOrder = 10;
    this.scene.add(this.helper);
    this.mixer = new T.AnimationMixer(this.actor);
    this.action = this.mixer.clipAction(gltf.animations[0]);
    this.action.setLoop(T.LoopOnce, 1);
    this.action.clampWhenFinished = true;
    this.action.play();
    this.duration = gltf.animations[0].duration;
    this.center = V(...display.center);
    this.floor = display.floor;
    this.length = display.height;
    this.home = angle;
    this.initialPitch = display.pitch;
    this.reset();
    this.plane.position.y = this.floor - 0.0005;
    const z = Math.max(1.25, this.length * 1.03);
    const camera = this.key.shadow.camera;
    Object.assign(camera, { left: -z, right: z, bottom: -z, top: z, near: 0.1, far: z * 5 + 10 });
    camera.updateProjectionMatrix();
    this.key.position.copy(this.center).addScaledVector(V(-3.55, 7, 3.5), Math.max(1, z / 3));
    this.key.target.position.copy(this.center);
    this.targets = ['foot_l', 'foot_r', 'ball_l', 'ball_r', 'pelvis'].map((n) =>
      this.actor.getObjectByName(n),
    );
    this.draw(0);
    return true;
  }
  draw(phase) {
    if (!this.actor) return;
    this.setTime(phase);
    const cam = this.camera,
      center = this.center;
    // Each camera is fitted to the entire performance at its starting angle.
    // Leave some room when orbiting and on very narrow screens.
    const orbit =
      Math.abs(Math.sin(this.yaw - this.home)) * 0.14 +
      Math.abs(Math.sin(this.pitch - this.initialPitch)) * 0.13;
    const half = (this.length * (1 + orbit) * 0.5) / this.zoom / Math.min(1, this.aspect);
    cam.top = half;
    cam.bottom = -half;
    cam.right = half * this.aspect;
    cam.left = -cam.right;
    const distance = Math.max(14, this.length * 2);
    cam.far = distance * 4;
    cam.position
      .set(
        Math.sin(this.yaw) * Math.cos(this.pitch),
        Math.sin(this.pitch),
        Math.cos(this.yaw) * Math.cos(this.pitch),
      )
      .multiplyScalar(distance)
      .add(center);
    cam.lookAt(center);
    cam.updateProjectionMatrix();
    for (let i = 0; i < 5; i++) {
      const shadow = this.shadows[i],
        target = this.targets[i];
      shadow.visible = !!target;
      if (!target) continue;
      const c = target.getWorldPosition(V()),
        d = Math.max(0, c.y - this.floor - (i === 4 ? 0.94 : i < 2 ? 0.1 : 0.019));
      shadow.position.set(c.x, this.floor + 0.0008, c.z);
      const r = (i === 4 ? 1.8 : i < 2 ? 0.35 : 0.27) + d * 0.74;
      shadow.scale.set(r, r * 0.92, 1);
      shadow.material.uniforms.strength.value =
        (i === 4 ? 0.15 : 0.49) * Math.exp(-(i === 4 ? 2 : 11) * d);
    }
    this.gl.render(this.scene, this.camera);
  }
  close() {
    this.serial++;
    this.mixer?.stopAllAction();
    this.lightMap.dispose();
    dispose(this.scene);
    this.gl.dispose();
  }
}
