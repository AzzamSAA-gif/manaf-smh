// A light glow round lamps, bright windows and gleams: what is brighter than white is taken out, softened in three sizes and handed to the last step (OutputPass).
import { HalfFloatType, LinearFilter, RawShaderMaterial, WebGLRenderTarget, Vector2, GLSL3, NoBlending } from '../three.module.min.js';
import { Pass, FullScreenQuad } from './Pass.js';
const V = 'in vec3 position; out vec2 v; void main(){ v=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }', H = 'precision highp float; uniform sampler2D t; uniform vec2 d; in vec2 v; out vec4 o; ';
const mat = f => new RawShaderMaterial({ glslVersion: GLSL3, uniforms: { t: { value: null }, d: { value: new Vector2() } }, vertexShader: V, fragmentShader: H + f, depthTest: false, depthWrite: false, blending: NoBlending });
export class GlowPass extends Pass {
  constructor(w, h) { super(); this.needsSwap = false; const rt = () => new WebGLRenderTarget(4, 4, { type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false }); this.a = [rt(), rt(), rt()]; this.b = [rt(), rt(), rt()];
    this.pick = mat('vec3 s(vec2 u){ vec3 c=texture(t,u).rgb; float l=max(c.r,max(c.g,c.b)); return min(c,vec3(5.))*smoothstep(.92,2.1,l); } void main(){ o=vec4((s(v+d)+s(v-d)+s(v+vec2(d.x,-d.y))+s(v+vec2(-d.x,d.y)))*.25,1.); }');
    this.soft = mat('void main(){ vec3 c=texture(t,v).rgb*.2270; c+=(texture(t,v+d*1.3846).rgb+texture(t,v-d*1.3846).rgb)*.3162+(texture(t,v+d*3.2308).rgb+texture(t,v-d*3.2308).rgb)*.0703; o=vec4(c,1.); }');
    this.fs = new FullScreenQuad(this.pick); this.setSize(w, h); }
  setSize(w, h) { this.w = w; this.h = h; [4, 8, 16].forEach((k, i) => { const x = Math.max(2, Math.ceil(w / k)), y = Math.max(2, Math.ceil(h / k)); this.a[i].setSize(x, y); this.b[i].setSize(x, y); }); }
  put(r, m, src, dx, dy, to) { m.uniforms.t.value = src; m.uniforms.d.value.set(dx, dy); this.fs.material = m; r.setRenderTarget(to); this.fs.render(r); }
  render(r, wb, rb) { const ac = r.autoClear; r.autoClear = false; this.put(r, this.pick, rb.texture, 1.1 / this.w, 1.1 / this.h, this.a[0]);
    for (let i = 0; i < 3; i++) { const A = this.a[i], B = this.b[i]; if (i) this.put(r, this.soft, this.a[i - 1].texture, 0.5 / this.a[i - 1].width, 0.5 / this.a[i - 1].height, A); for (let n = 0; n < 2; n++) { this.put(r, this.soft, A.texture, (1 + n) / A.width, 0, B); this.put(r, this.soft, B.texture, 0, (1 + n) / A.height, A); } }
    r.autoClear = ac; r.setRenderTarget(null); }
  dispose() { this.a.concat(this.b).forEach(t => t.dispose()); this.pick.dispose(); this.soft.dispose(); this.fs.dispose(); }
}
