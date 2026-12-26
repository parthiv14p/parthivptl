import { drawing, onDrawing, toPath } from './drawing.js';
import { dpr as sharp, phone } from './quality.js';

/**
 * THE PORTRAIT. The cut-out photo with a soft depth map: when the pointer moves, near parts
 * (nose, glasses, collar) shift a little more than far parts, so he seems to turn. The lamp of
 * a lamp (lamp.js) lights him, and the visitor's drawing is sewn on his bag or jacket.
 * Plain WebGL; without it the <img> underneath stays visible.
 */
const V = `attribute vec2 a; varying vec2 u; uniform vec2 pad;
void main(){ u = (a - pad) / (1. - 2. * pad); gl_Position = vec4(a.x * 2. - 1., 1. - a.y * 2., 0., 1.); }`;
const F = `precision highp float; varying vec2 u; uniform sampler2D img, dep, form, patch; uniform vec2 turn, light; uniform float on, ratio, sewn, warm; uniform vec4 left, right, badge;
float D(vec2 p){ return texture2D(dep, clamp(p, 0., 1.)).r; }
// One lens: how much of this point is glass (a), and what it reflects (rgb): the yellow wall and the window of the lamp
vec4 lens(vec2 p, vec2 c, vec2 r){
  vec2 q = (p - c) / r;
  float d = pow(abs(q.x) / (1. - .14 * clamp(q.y, 0., 1.)), 3.2) + pow(abs(q.y), 3.2);
  float glass = 1. - smoothstep(.55, .95, d);
  vec3 sky = vec3(1., .74, .1) * (.015 + .17 * smoothstep(.7, -1., q.y + q.x * .18));
  vec2 o = q - vec2(light.x * .75, light.y * .55 + .12);
  o.x += o.y * .22;
  float box = smoothstep(.36, .2, abs(o.x)) * smoothstep(.62, .3, abs(o.y));
  return vec4(sky + vec3(1., .95, .82) * box * .13, glass);
}
void main(){
  vec2 p = u;
  for (int i = 0; i < 7; i++) p = u + turn * (D(p) - .42);
  if (p.x < 0. || p.y < 0. || p.x > 1. || p.y > 1.) { gl_FragColor = vec4(0.); return; }
  vec4 c = texture2D(img, p);
  float A = max(c.a, .001);
  vec3 own = c.rgb / A;
  float tone = dot(own, vec3(.33));
  vec3 n = normalize(texture2D(form, p).xyz * 2. - 1.);
  vec3 l = normalize(vec3(light.x * 1.15, light.y * .9, .62));
  // The same photo in new light: the side to the lamp gets brighter, the other side goes into shadow
  float k = dot(n, l);
  float lit = .56 + .62 * smoothstep(-.35, 1., k);
  vec3 v = own * lit * vec3(1.02, 1., .965);
  // Cloth and hair shine where they look to the lamp
  float gloss = pow(max(dot(n, normalize(l + vec3(0., 0., 1.))), 0.), 16.);
  v += vec3(1., .94, .82) * gloss * (.035 + tone * .16);
  // Light comes back from the yellow wall and touches his edges
  float edge = pow(1. - max(n.z, 0.), 1.7);
  v += vec3(1., .69, .03) * warm * edge * (.05 + tone * .5) * (.45 + .55 * smoothstep(.2, -.8, k));
  // What the visitor drew, sewn on
  vec2 q = (p - badge.xy) * vec2(ratio, 1.) / badge.z;
  float cs = cos(badge.w), sn = sin(badge.w);
  q = vec2(cs * q.x + sn * q.y, cs * q.y - sn * q.x) + .5;
  if (sewn > 0. && q.x > 0. && q.y > 0. && q.x < 1. && q.y < 1.) {
    vec4 t = texture2D(patch, q);
    v *= 1. - t.g * .55 * sewn;
    v = mix(v, t.b * vec3(.95, .17, .1) * (.5 + .75 * smoothstep(-.3, 1., k)), t.r * sewn);
  }
  vec4 g = p.x < (left.x + right.x) * .5 ? lens(p, left.xy, left.zw) : lens(p, right.xy, right.zw);
  v += g.rgb * g.a;
  gl_FragColor = vec4(min(v, 1.) * mix(.12, 1., on) * c.a, c.a);
}`;

export const PAD = [0.05, 0.04];

/** who: LEAP or PHOTO (figures.js). lamp: the light of his studio. warm: how much the wall shines back. */
export function createPortrait(canvas, img, { who, lamp, warm = 1 }) {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return Promise.reject(new Error('no webgl'));
  const program = gl.createProgram();
  [[gl.VERTEX_SHADER, V], [gl.FRAGMENT_SHADER, F]].forEach(([type, src]) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    gl.attachShader(program, s);
  });
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return Promise.reject(new Error('shader'));
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(program, 'a');
  gl.enableVertexAttribArray(a);
  gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  const at = Object.fromEntries(['pad', 'turn', 'light', 'on', 'ratio', 'img', 'dep', 'form', 'patch', 'sewn', 'warm', 'left', 'right', 'badge'].map((k) => [k, gl.getUniformLocation(program, k)]));
  gl.uniform2f(at.pad, ...PAD);
  gl.uniform1f(at.ratio, who.w / who.h);
  gl.uniform1i(at.img, 0);
  gl.uniform1i(at.dep, 1);
  gl.uniform1i(at.form, 2);
  gl.uniform1i(at.patch, 3);
  gl.uniform4f(at.left, ...who.lens[0]);
  gl.uniform4f(at.right, ...who.lens[1]);
  gl.uniform4f(at.badge, ...who.badge);
  gl.uniform1f(at.warm, warm);

  const texture = (unit, source) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, unit === 0);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach((w) => gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  };
  const depth = new Image();
  depth.src = who.depth;
  // Which way every point of him looks, so that a lamp can light the photo
  const form = new Image();
  form.src = who.form;

  /* The drawing as red embroidery. r: thread, g: its small shadow, b: how bright each stitch is */
  const cloth = document.createElement('canvas');
  cloth.width = cloth.height = 256;
  const sew = () => {
    const x = cloth.getContext('2d');
    const line = (colour, width, dash, dx = 0, dy = 0) => {
      x.save();
      x.translate(34 + dx, 34 + dy);
      x.scale(1.88, 1.88);
      x.strokeStyle = colour;
      x.lineWidth = width;
      x.lineJoin = 'round';
      x.lineCap = dash ? 'butt' : 'round';
      if (dash) x.setLineDash(dash);
      x.stroke(new Path2D(toPath(drawing.strokes)));
      x.restore();
    };
    x.globalCompositeOperation = 'source-over';
    x.fillStyle = '#000';
    x.fillRect(0, 0, 256, 256);
    x.globalCompositeOperation = 'lighter';
    line('#0f0', 12, null, 3, 5);
    line('#f0a', 8.4);
    line('#005', 8.4, [2.1, 1.1]);
    texture(3, cloth);
  };

  return Promise.all([img.decode(), depth.decode(), form.decode()]).then(() => {
    texture(0, img);
    texture(1, depth);
    texture(2, form);
    sew();
    onDrawing(sew);
    return {
      resize() {
        const scale = Math.max(1.25, sharp(phone ? 1.5 : 1.75));
        const w = Math.round(canvas.offsetWidth * scale);
        const h = Math.round(canvas.offsetHeight * scale);
        if (canvas.width === w && canvas.height === h) return;
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      },
      /** x, y: how far he turns. sewn: 1 when the drawing is sewn on. */
      draw(x, y, sewn = 1) {
        gl.uniform2f(at.turn, x * who.turn[0], y * who.turn[1]);
        gl.uniform2f(at.light, lamp.x, lamp.y);
        gl.uniform1f(at.on, lamp.on);
        gl.uniform1f(at.sewn, sewn);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      },
    };
  });
}
