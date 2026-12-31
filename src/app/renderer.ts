const fragment = `
precision highp float;
uniform vec2 res,mouse;
uniform float time,lane,burst,scroll,zoom,spin,spread,layer;
mat2 turn(float a){float s=sin(a),c=cos(a);return mat2(c,-s,s,c);}
float box(vec2 p,float b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float line(float d,float w){return 1.-smoothstep(0.,w,abs(d));}
float hash(vec2 p){return fract(sin(dot(p,vec2(51.17,78.31)))*43758.54);}
void main(){
vec2 uv=(gl_FragCoord.xy-.5*res)/res.y*2.;
float t=time;uv/=zoom;
vec3 violet=vec3(.46,.22,1.),ice=vec3(.19,.83,1.);
vec3 accent=lane<.5?ice:lane<1.5?violet:vec3(.24,1.,.74);
vec3 col=vec3(.032,.026,.075)+violet*.28*exp(-dot(uv,uv)*2.);
for(int j=1;j<=3;j++){
float f=float(j);
vec2 st=(uv+mouse*.045*f)*vec2(19.,16.)+vec2(t*.18*f,-t*.32);
float seed=hash(floor(st));
col+=mix(ice,violet,seed)*step(.83,seed)*line(length(fract(st)-.5),.045*f)*(.55+.4*sin(seed*68.+t));
}
for(int j=0;j<3;j++){
float f=float(j);
vec2 z=turn(f*2.0944+.06*sin(t*.5))*uv;
z.y*=2.9;
float d=length(z)-.94,phase=atan(z.y,z.x)-t*(.75+f*.22);
float selected=1.-step(.2,abs(f-lane));
col+=mix(violet,accent,selected)*(.13+.42*selected)*line(d,.006);
col+=mix(ice,accent,selected)*exp(-abs(d)*82.)*pow(.5+.5*cos(phase*3.),48.)*(1.+burst);
}
vec3 eye=vec3(0.,0.,3.9),dir=normalize(vec3(uv*(1.-scroll*.14),-3.7));
mat2 pitch=turn(.57+mouse.y*.32+.06*cos(t*.4));
mat2 yaw=turn(.76+spin+mouse.x*.72+.12*sin(.53*t));
eye.yz=pitch*eye.yz;dir.yz=pitch*dir.yz;
eye.xz=yaw*eye.xz;dir.xz=yaw*dir.xz;
for(int j=0;j<5;j++){
float f=float(j);
float height=(f-2.)*(.166+.067*scroll+.035*burst+.106*spread)+.023*sin(t*1.5+f*.7);
vec3 hit=eye+dir*((height-eye.y)/dir.y);
vec2 p=hit.xz;
float d=box(p,.464,.075);
float edge=line(d,.009);
float inside=1.-smoothstep(-.003,.003,d);
float beam=pow(.5+.5*sin(9.*p.x+5.*p.y-t*2.+f),8.);
float lit=1.-step(.2,abs(f-layer));
vec3 glass=mix(vec3(.06,.045,.18),accent,.19+beam*.15+.16*p.y);
vec2 grid=abs(fract(p*17.)-.5);
glass+=vec3(.08,.06,.14)*line(min(grid.x,grid.y),.035);
glass+=accent*(.4*exp(-abs(d)*15.)+.23*line(d+.036,.004));
float rim=exp(-abs(d)*70.);
glass+=lit*ice*.46+accent*rim*.37;
float circuit=step(.975,cos(p.x*48.+sin(p.y*26.)))*step(.5,sin(p.y*19.+t));
glass+=circuit*beam*ice*.48;
float bevel=box(p+vec2(.014,-.014),.464,.075);
col+=line(bevel,.009)*mix(ice,accent,beam)*.67;
col=mix(col,glass,.79*inside);
col+=accent*exp(-abs(d)*39.)*.49+vec3(.88,.81,1.)*edge;
col+=ice*line(d+.02,.004)*beam;
float radius=length(p);
col+=accent*exp(-radius*6.)*(1.+burst);
if(j==4){
vec2 m=turn(-.785)*p;
float logo=0.;
for(int k=0;k<3;k++){float y=m.y-float(k)*.087+.052-abs(m.x)*.47;logo=max(logo,line(y,.035)*step(abs(m.x),.183));}
col+=vec3(.92,.96,1.)*logo;
}
}
vec2 spark=uv;
float pulse=length(spark)-1.1*(1.-burst);
col+=accent*line(pulse,.032)*burst;
col+=ice*line(length(uv-mouse*vec2(2.3,-2.)),.16)*.11;
gl_FragColor=vec4(col,1.);
}`;
export function renderer(
  el: HTMLCanvasElement,
  paused: boolean,
  params: {
    lane: number;
    start: number;
    zoom: number;
    spin: number;
    layer: number;
    quality: number;
  },
  fallback: () => void,
) {
  const gl = el.getContext("webgl", { alpha: false, antialias: false });
  if (!gl) return fallback();
  const program = gl.createProgram()!;
  for (const [kind, src] of [
    [
      gl.VERTEX_SHADER,
      "attribute vec2 pos;void main(){gl_Position=vec4(pos,0.,1.);}",
    ],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(kind)!;
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return fallback();
  }
  gl.useProgram(program);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW,
  );
  const p = gl.getAttribLocation(program, "pos");
  gl.enableVertexAttribArray(p);
  gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
  const u = (s: string) => gl.getUniformLocation(program, s);
  const res = u("res"),
    mouse = u("mouse"),
    time = u("time"),
    lane = u("lane"),
    burst = u("burst"),
    scroll = u("scroll"),
    zoom = u("zoom"),
    spin = u("spin"),
    spread = u("spread"),
    layer = u("layer");
  let opening = 0;
  let raf = 0,
    last = 0,
    x = 0,
    y = 0,
    tx = 0,
    ty = 0,
    visible = false;
  const draw = (now: number) => {
    cancelAnimationFrame(raf);
    if (!visible || document.hidden) return;
    if (!paused) raf = requestAnimationFrame(draw);
    if (!paused && now - last < (params.quality === 900 ? 33 : 66)) return;
    last = now;
    const r = el.getBoundingClientRect();
    const w = Math.min(
      params.quality,
      Math.round(r.width * Math.min(devicePixelRatio, 1.5)),
    );
    if (!w) return;
    if (el.width !== w) {
      el.width = w;
      el.height = Math.round(w * 0.87);
      gl.viewport(0, 0, w, el.height);
    }
    x += (tx - x) * 0.095;
    y += (ty - y) * 0.095;
    gl.uniform2f(res, w, el.height);
    gl.uniform2f(mouse, x, y);
    gl.uniform1f(time, paused ? 0 : now / 1000);
    gl.uniform1f(lane, params.lane);
    opening += ((params.layer >= 0 ? 1 : 0) - opening) * (paused ? 1 : 0.085);
    gl.uniform1f(zoom, params.zoom - opening * 0.15);
    gl.uniform1f(spin, params.spin);
    gl.uniform1f(spread, opening);
    gl.uniform1f(layer, params.layer);
    gl.uniform1f(
      burst,
      paused ? 0 : Math.max(0, 1 - (now - params.start) / 1200),
    );
    gl.uniform1f(
      scroll,
      paused ? 0 : Math.min(1, Math.max(0, -r.top / r.height)),
    );
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const capture = (e: PointerEvent) => el.setPointerCapture(e.pointerId);
  el.addEventListener("pointerdown", capture);
  const move = (e: PointerEvent) => {
    const r = el.getBoundingClientRect();
    if (e.buttons === 1) params.spin += e.movementX * 0.012;
    tx = (e.clientX - r.left) / r.width - 0.5;
    ty = (e.clientY - r.top) / r.height - 0.5;
  };
  const refresh = () => draw(performance.now());
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    refresh();
  });
  io.observe(el);
  el.addEventListener("pointermove", move);
  window.addEventListener("resize", refresh);
  document.addEventListener("visibilitychange", refresh);
  el.addEventListener("webglcontextlost", fallback);
  return () => {
    cancelAnimationFrame(raf);
    io.disconnect();
    el.removeEventListener("pointerdown", capture);
    el.removeEventListener("pointermove", move);
    el.removeEventListener("webglcontextlost", fallback);
    window.removeEventListener("resize", refresh);
    document.removeEventListener("visibilitychange", refresh);
    gl.deleteBuffer(buf);
    gl.deleteProgram(program);
  };
}
