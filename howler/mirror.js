/* The shop's mirror: the room once more, seen through the glass by an eye as far behind it as the real one is in front.
   The glass is that camera's near plane, so every pixel is used and nothing behind the mirror gets in the way. One picture per eye. */
import * as T from '../cubes/three.module.min.js';

const M = new T.Matrix4(), BACK = new T.Quaternion(0, 1, 0, 0), F = new T.Frustum(), FAR = 20;
export function behind(cam, eye, w, h) { // eye: in the mirror's own space, x right, y up, z out of the glass
  cam.position.set(eye.x, eye.y, -eye.z); cam.quaternion.copy(BACK);
  cam.projectionMatrix.makePerspective(eye.x - w / 2, eye.x + w / 2, h / 2 - eye.y, -h / 2 - eye.y, eye.z, eye.z + FAR); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
}
export class Mirror {
  constructor(w, h) {
    this.w = w; this.h = h; this.cam = new T.Camera(); this.cams = [];
    this.pics = [0, 1].map(() => { const r = new T.WebGLRenderTarget(1024, Math.round(1024 * h / w), { samples: 4, internalFormat: 'RGBA8', colorSpace: T.SRGBColorSpace }); r.isXRRenderTarget = true; return r; }); // finished colours like on the screen, so every material keeps the shader it has
    const look = new T.ShaderMaterial({ uniforms: { pic: { value: null } }, vertexShader: 'varying vec2 at; void main() { at = vec2(1. - uv.x, uv.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform sampler2D pic; varying vec2 at; void main() { gl_FragColor = vec4(texture2D(pic, at).rgb * vec3(.93, .97, .96), 1.); }' });
    this.glass = new T.Mesh(new T.PlaneGeometry(w, h), look); this.glass.geometry.computeBoundingBox();
    this.glass.onBeforeRender = (r, s, cam) => { look.uniforms.pic.value = this.pics[Math.max(0, this.cams.indexOf(cam))].texture; look.uniformsNeedUpdate = true; };
  }
  // just before the real picture. cams: one per eye, inside rig. dress(true) shows the player as others see them, dress(false) puts it back
  draw(ren, scene, rig, cams, dress) {
    const { glass, cam, w, h } = this, todo = []; this.cams = cams; rig.updateMatrixWorld(); glass.updateWorldMatrix(true, false); const box = glass.geometry.boundingBox.clone().applyMatrix4(glass.matrixWorld);
    cams.forEach((c, i) => {
      const at = rig.matrixWorld.clone().multiply(c.matrix), eye = new T.Vector3().setFromMatrixPosition(at).applyMatrix4(M.copy(glass.matrixWorld).invert());
      if (eye.z > 0.02 && !(eye.z < 4 && Math.abs(eye.x) > 3.7) && F.setFromProjectionMatrix(M.copy(at).invert().premultiply(c.projectionMatrix)).intersectsBox(box)) todo.push([this.pics[i], eye]); // the corridor is next to it, behind a wall
    });
    if (!todo.length) return 0;
    const old = ren.getRenderTarget(), xr = ren.xr.enabled; ren.xr.enabled = false; glass.visible = false; dress(true);
    for (const [pic, eye] of todo) { behind(cam, eye, w, h); cam.position.applyMatrix4(glass.matrixWorld); cam.quaternion.premultiply(glass.getWorldQuaternion(new T.Quaternion())); ren.setRenderTarget(pic); ren.render(scene, cam); }
    dress(false); glass.visible = true; ren.xr.enabled = xr; ren.setRenderTarget(old); return todo.length;
  }
}
