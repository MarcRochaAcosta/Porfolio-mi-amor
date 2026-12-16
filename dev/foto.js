/* Render fotográfico por acumulación (fuera de línea, para generar imágenes):
   cada muestra mueve luces y cámara un poco; la media da sombras suaves de cielo y sol, rebote de luz y antialiasing perfecto. */
import * as THREE from "three";

const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
export { halton };

export function createFoto(renderer, W, H) {
  const rtS = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
  const rtA = new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType, depthBuffer: false });
  const rtL = new THREE.WebGLRenderTarget(128, 64, { type: THREE.FloatType, depthBuffer: false });
  const qGeo = new THREE.PlaneGeometry(2, 2), qCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 2); qCam.position.z = 1;
  const vs = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }";
  const addM = new THREE.ShaderMaterial({ uniforms: { t: { value: rtS.texture }, w: { value: 1 } }, vertexShader: vs, fragmentShader: "uniform sampler2D t; uniform float w; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(t, vUv).rgb * w, 1.); }", blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, transparent: true });
  const copyM = new THREE.ShaderMaterial({ uniforms: { t: { value: rtA.texture } }, vertexShader: vs, fragmentShader: "uniform sampler2D t; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(t, vUv).rgb, 1.); }", depthTest: false, depthWrite: false });
  const qs = new THREE.Scene(), q = new THREE.Mesh(qGeo, addM); q.frustumCulled = false; qs.add(q);
  const os = new THREE.Scene(), o = new THREE.Mesh(qGeo, new THREE.MeshBasicMaterial({ map: rtA.texture })); o.frustumCulled = false; os.add(o);

  /* luminancia media logarítmica del acumulado (autoexposición) */
  function meanLum() {
    q.material = copyM; renderer.setRenderTarget(rtL); renderer.render(qs, qCam); q.material = addM;
    const px = new Float32Array(128 * 64 * 4); renderer.readRenderTargetPixels(rtL, 0, 0, 128, 64, px); let s = 0, n = 0;
    for (let i = 0; i < px.length; i += 4) { const l = 0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]; s += Math.log(1e-4 + l); n++; }
    return Math.exp(s / n);
  }

  async function render(scene, cam, N, perSample, { key = 0.2, expMul = 1, minE = 0.3, maxE = 12, exposure = 0, offset = 0 } = {}) {
    renderer.setRenderTarget(rtA); renderer.setClearColor(0x000000, 1); renderer.clear(); addM.uniforms.w.value = 1 / N;
    for (let i = 0; i < N; i++) {
      perSample(i + offset, N);
      cam.setViewOffset(W, H, halton(i + 1 + offset, 2) - 0.5, halton(i + 1 + offset, 3) - 0.5, W, H);
      renderer.setRenderTarget(rtS); renderer.clear(); renderer.render(scene, cam);
      renderer.setRenderTarget(rtA); renderer.autoClear = false; renderer.render(qs, qCam); renderer.autoClear = true;
      renderer.getContext().finish(); await new Promise((r) => setTimeout(r, 0));
    }
    cam.clearViewOffset();
    const L = meanLum(), e = exposure || Math.min(maxE, Math.max(minE, (key / L) * expMul)); renderer.toneMappingExposure = e;
    renderer.setRenderTarget(null); renderer.render(os, qCam);
    return { exposure: e, lum: L };
  }
  return { render };
}

/* dirección aleatoria en la cúpula del cielo, ponderada por coseno */
export function skyDir(i, minEl = 0.06) { const u = Math.max(minEl, halton(i + 7, 5)), v = halton(i + 7, 7), r = Math.sqrt(1 - u), ph = v * Math.PI * 2; return new THREE.Vector3(r * Math.cos(ph), Math.sqrt(u) + 0.0, r * Math.sin(ph)).normalize(); }

export function skyDome(top, mid, bottom) {
  return new THREE.Mesh(new THREE.SphereGeometry(120, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { a: { value: new THREE.Color(top) }, b: { value: new THREE.Color(mid) }, c: { value: new THREE.Color(bottom) } },
    vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: "uniform vec3 a; uniform vec3 b; uniform vec3 c; varying vec3 vP; void main(){ float y = vP.y; vec3 col = y > 0. ? mix(b, a, pow(clamp(y, 0., 1.), .55)) : mix(b, c, clamp(-y * 6., 0., 1.)); gl_FragColor = vec4(col, 1.); }" }));
}
