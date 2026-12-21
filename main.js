/* The Change Media — v2 interactions
   Vanilla JS + GSAP (ScrollTrigger, Draggable, Inertia, MorphSVG) + Lenis + three.js */
(() => {
  const d = document, html = d.documentElement, body = d.body;
  const $ = (s, c = d) => c.querySelector(s);
  const $$ = (s, c = d) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const esc = s => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const loader = $('.loader');
  const unlock = () => { window.__tcmReady = true; loader && loader.remove(); body.classList.remove('is-loading'); };

  /* ---------- Split text into words + chars ---------- */
  $$('[data-chars], [data-fill]').forEach(el => {
    const words = el.textContent.trim().split(/\s+/);
    el.innerHTML = words.map(w => `<span class="wd">${[...w].map(c => `<span class="ch">${esc(c)}</span>`).join('')}</span>`).join(' ');
  });

  /* ---------- Contact form ---------- */
  const form = $('#contactForm');
  if (form) {
    const status = $('.form__status', form);
    form.addEventListener('submit', e => {
      e.preventDefault();
      let ok = true;
      $$('[required]', form).forEach(f => {
        const bad = !f.value.trim() || (f.type === 'email' && !/^\S+@\S+\.\S+$/.test(f.value));
        f.closest('.field').classList.toggle('is-error', bad);
        if (bad) ok = false;
      });
      if (!ok) { status.textContent = 'Add your name, a valid email and a short message so we can reply.'; $('.is-error input, .is-error textarea', form)?.focus(); return; }
      status.textContent = `Thanks, ${$('#f-name').value.trim().split(' ')[0]}. This preview isn't wired to an inbox yet — on the live site this form sends to Hello@thechangemediaco.com.`;
    });
    form.addEventListener('input', e => e.target.closest('.field')?.classList.remove('is-error'));
  }

  /* ---------- Services rows: tap / click to expand ---------- */
  $$('.row').forEach(row => {
    const btn = $('.row__head', row);
    btn.addEventListener('click', () => {
      const open = !row.classList.contains('is-open');
      $$('.row.is-open').forEach(r => { r.classList.remove('is-open'); $('.row__head', r).setAttribute('aria-expanded', 'false'); });
      row.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', open);
    });
  });

  if (!window.gsap || !window.ScrollTrigger) { unlock(); return; }

  /* =========================================================
     GSAP from here
     ========================================================= */
  gsap.registerPlugin(ScrollTrigger);
  const hasDrag = !!window.Draggable;
  const hasInertia = !!window.InertiaPlugin;
  const hasMorph = !!window.MorphSVGPlugin;
  if (hasDrag) gsap.registerPlugin(Draggable);
  if (hasInertia) gsap.registerPlugin(InertiaPlugin);
  if (hasMorph) gsap.registerPlugin(MorphSVGPlugin);
  gsap.defaults({ ease: 'expo.out', duration: 1.1 });
  const rnd = gsap.utils.random;
  const clamp = gsap.utils.clamp;

  /* ---------- Smooth scroll ---------- */
  let lenis = null;
  if (window.Lenis && !reduce) {
    lenis = new Lenis({ lerp: 0.08, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    lenis.stop();
  }
  const goTo = (target, immediate = false) => {
    const el = target === '#top' ? 0 : (typeof target === 'string' ? $(target) : target);
    if (el === null) return;
    if (lenis) lenis.scrollTo(el, { immediate, force: true, duration: 1.6 });
    else if (typeof el === 'number') scrollTo({ top: el, behavior: immediate ? 'auto' : 'smooth' });
    else el.scrollIntoView({ behavior: immediate ? 'auto' : 'smooth' });
  };

  /* =========================================================
     3D ORB (three.js) — liquid sun with orbiting shapes
     ========================================================= */
  const NOISE = `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0); const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy)); vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz); vec3 l=1.0-g; vec3 i1=min(g.xyz,l.zxy); vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx; vec3 x2=x0-i2+C.yyy; vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857; vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z); vec4 x_=floor(j*ns.z); vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy; vec4 y=y_*ns.x+ns.yyyy; vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy); vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0; vec4 s1=floor(b1)*2.0+1.0; vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy; vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x); vec3 p1=vec3(a0.zw,h.y); vec3 p2=vec3(a1.xy,h.z); vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x; p1*=norm.y; p2*=norm.z; p3*=norm.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0); m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}`;
  const VERT = `
uniform float uTime; uniform float uAmp; uniform float uFreq; uniform vec2 uMouse;
varying vec3 vN; varying vec3 vV; varying float vD; varying vec3 vObj;
${NOISE}
float disp(vec3 n){
  float t=uTime*0.32;
  return uAmp*(snoise(n*uFreq+vec3(t,t*0.6,uMouse.x*0.5)) + 0.18*snoise(n*uFreq*2.2-vec3(uMouse.y*0.5,t,0.0)));
}
void main(){
  vec3 n=normalize(position);
  vec3 tg=normalize(cross(n, abs(n.y)>0.99 ? vec3(1.0,0.0,0.0) : vec3(0.0,1.0,0.0)));
  vec3 bt=normalize(cross(n,tg));
  float e=0.02;
  vec3 n1=normalize(n+tg*e); vec3 n2=normalize(n+bt*e);
  float d0=disp(n);
  vec3 p0=n*(1.0+d0); vec3 p1=n1*(1.0+disp(n1)); vec3 p2=n2*(1.0+disp(n2));
  vec3 nn=normalize(cross(p1-p0,p2-p0)); if(dot(nn,n)<0.0) nn=-nn;
  vD=d0; vObj=n;
  vec4 mv=modelViewMatrix*vec4(p0,1.0);
  vV=-mv.xyz; vN=normalize(normalMatrix*nn);
  gl_Position=projectionMatrix*mv;
}`;
  const FRAG = `
uniform vec3 uC1; uniform vec3 uC2; uniform vec3 uC3; uniform vec3 uRim; uniform vec3 uGold; uniform float uBlink;
varying vec3 vN; varying vec3 vV; varying float vD; varying vec3 vObj;
float faceMask(vec3 o){
  if(o.z<0.0) return 0.0;
  vec2 uv=o.xy;
  float aa=0.012;
  vec2 e1=(uv-vec2(-0.2,0.16))*vec2(1.0,1.0/max(uBlink,0.08));
  vec2 e2=(uv-vec2(0.2,0.16))*vec2(1.0,1.0/max(uBlink,0.08));
  float eyes=max(1.0-smoothstep(0.075-aa,0.075+aa,length(e1)),1.0-smoothstep(0.075-aa,0.075+aa,length(e2)));
  vec2 c=vec2(0.0,0.1);
  float d=abs(length(uv-c)-0.4);
  float arc=(1.0-smoothstep(0.036-aa,0.036+aa,d))*smoothstep(0.02,0.06,c.y-uv.y-0.12)*step(abs(uv.x),0.36);
  return max(eyes,arc)*smoothstep(0.15,0.35,o.z);
}
void main(){
  vec3 N=normalize(vN); vec3 V=normalize(vV); vec3 L=normalize(vec3(-0.55,0.7,0.85));
  float dif=max(dot(N,L),0.0);
  vec3 deep=mix(uGold,uC3,0.18);
  vec3 col=mix(deep,uC1,smoothstep(-0.15,0.75,dif));
  col=mix(col,uC2,smoothstep(0.55,1.0,dif)*0.55);
  vec3 F=normalize(vec3(0.7,-0.45,0.5));
  col+=uRim*0.22*pow(max(dot(N,F),0.0),1.5);
  vec3 H=normalize(L+V);
  col+=vec3(1.0,0.98,0.9)*pow(max(dot(N,H),0.0),90.0)*1.1;
  col+=vec3(1.0,0.96,0.85)*pow(max(dot(N,normalize(vec3(0.4,0.8,0.6)+V)),0.0),30.0)*0.18;
  float fr=pow(1.0-max(dot(N,V),0.0),3.0);
  col=mix(col,vec3(1.0,0.97,0.88),fr*0.45);
  col=mix(col,uC2,smoothstep(0.05,0.2,vD)*0.2);
  vec3 ink=mix(uC3,uC3*1.8,smoothstep(0.0,1.0,dif))+vec3(1.0)*pow(max(dot(N,H),0.0),90.0)*0.35;
  col=mix(col,ink,faceMask(normalize(vObj)));
  gl_FragColor=vec4(col,1.0);
}`;

  function makeOrb(canvas) {
    if (!window.THREE || !canvas) return null;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch (e) { return null; }
    if (!renderer.getContext()) return null;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
    renderer.setClearColor(0x000000, 0);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
    camera.position.z = 9;
    scene.add(new THREE.AmbientLight(0xffffff, 0.55));
    const sunLight = new THREE.DirectionalLight(0xffffff, 0.85);
    sunLight.position.set(-3, 4, 5);
    scene.add(sunLight);

    const uniforms = {
      uTime: { value: 0 }, uAmp: { value: 0.0 }, uFreq: { value: 0.9 }, uBlink: { value: 1 }, uMouse: { value: new THREE.Vector2() },
      uC1: { value: new THREE.Color('#F6C431') }, uC2: { value: new THREE.Color('#FFE79A') },
      uC3: { value: new THREE.Color('#0B2E1F') }, uRim: { value: new THREE.Color('#B8DCC9') }, uGold: { value: new THREE.Color('#C99A12') }
    };
    const group = new THREE.Group();
    scene.add(group);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(1, 180, 180), new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: FRAG }));
    orb.scale.setScalar(1.55);
    group.add(orb);

    const ringA = new THREE.Mesh(new THREE.TorusGeometry(2.45, 0.018, 16, 240), new THREE.MeshBasicMaterial({ color: 0xB8DCC9, transparent: true }));
    ringA.rotation.set(1.15, 0.25, 0);
    const ringB = new THREE.Mesh(new THREE.TorusGeometry(2.9, 0.01, 12, 240), new THREE.MeshBasicMaterial({ color: 0xFFF9E6, transparent: true, opacity: 0.5 }));
    ringB.rotation.set(1.4, -0.5, 0.3);
    group.add(ringA, ringB);

    const sats = [
      { m: new THREE.Mesh(new THREE.SphereGeometry(0.2, 32, 32), new THREE.MeshLambertMaterial({ color: 0xF2C9C4 })), r: 2.45, s: 0.55, o: 0, ring: ringA },
      { m: new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.08, 16, 48), new THREE.MeshLambertMaterial({ color: 0xB8DCC9 })), r: 2.9, s: -0.38, o: 2, ring: ringB },
      { m: new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 0), new THREE.MeshLambertMaterial({ color: 0xFFF9E6, flatShading: true })), r: 2.45, s: 0.55, o: 3.4, ring: ringA },
      { m: new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), new THREE.MeshLambertMaterial({ color: 0xF6C431, flatShading: true })), r: 2.9, s: -0.38, o: 4.6, ring: ringB }
    ];
    sats.forEach(s => s.ring.add(s.m));

    let w = 1, h = 1, baseX = 0, baseY = 0, baseS = 1, scrollP = 0, active = true;
    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    const jiggle = { v: 0 };
    const blink = () => {
      gsap.timeline({ onComplete: () => gsap.delayedCall(rnd(2.2, 5), blink) })
        .to(uniforms.uBlink, { value: 0.06, duration: 0.08, ease: 'power2.in' })
        .to(uniforms.uBlink, { value: 1, duration: 0.14, ease: 'power2.out' });
    };
    gsap.delayedCall(2.5, blink);
    canvas.closest('section').addEventListener('pointerdown', () => {
      gsap.fromTo(jiggle, { v: 0.16 }, { v: 0, duration: 1.6, ease: 'elastic.out(1, 0.3)', overwrite: true });
    });
    const resize = () => {
      w = canvas.clientWidth; h = canvas.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h; camera.updateProjectionMatrix();
      const visH = 2 * Math.tan((camera.fov * Math.PI) / 360) * camera.position.z;
      const visW = visH * camera.aspect;
      const wide = w > 900;
      baseX = wide ? visW * 0.24 : 0;
      baseY = wide ? visH * 0.06 : visH * 0.2;
      baseS = wide ? Math.min(1.05, visH / 6.4) : Math.min(0.72, visW / 6.6);
    };
    new ResizeObserver(resize).observe(canvas);
    resize();

    const tick = (time) => {
      if (!active) return;
      mouse.x += (mouse.tx - mouse.x) * 0.05;
      mouse.y += (mouse.ty - mouse.y) * 0.05;
      uniforms.uTime.value = time;
      uniforms.uMouse.value.set(mouse.x, mouse.y);
      uniforms.uAmp.value = jiggle.v + scrollP * 0.28;
      const p = scrollP;
      group.position.x = baseX * (1 - p) + mouse.x * 0.35;
      group.position.y = baseY * (1 - p) - mouse.y * 0.25 + Math.sin(time * 0.8) * 0.08;
      group.scale.setScalar(baseS * (1 + p * p * 7));
      group.rotation.y = mouse.x * 0.2;
      group.rotation.x = mouse.y * 0.12;
      orb.rotation.y = mouse.x * 0.55 + Math.sin(time * 0.6) * 0.12;
      orb.rotation.x = mouse.y * 0.4 + Math.sin(time * 0.45) * 0.06;
      ringA.rotation.z = time * 0.25; ringB.rotation.z = -time * 0.18;
      ringA.material.opacity = ringB.material.opacity = Math.max(0, 1 - p * 2.2);
      sats.forEach(s => {
        const a = time * s.s + s.o;
        s.m.position.set(Math.cos(a) * s.r, Math.sin(a) * s.r, 0);
        s.m.rotation.x += 0.02; s.m.rotation.y += 0.015;
      });
      renderer.render(scene, camera);
    };
    gsap.ticker.add(tick);
    return {
      mouse: (x, y) => { mouse.tx = x; mouse.ty = y; },
      scroll: p => { scrollP = p; },
      active: v => { active = v; }
    };
  }


  /* =========================================================
     PROCESS 3D sculptures (three.js, clay-gloss look)
     ========================================================= */
  function makeProc3d(canvas) {
    if (!window.THREE || !canvas) return null;
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch (e) { return null; }
    if (!renderer.getContext()) return null;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
    camera.position.set(0, 0.4, 10);
    camera.lookAt(0, 0, 0);
    scene.add(new THREE.HemisphereLight(0xFFF9E6, 0x0B2E1F, 0.85));
    const key = new THREE.DirectionalLight(0xffffff, 1.15); key.position.set(-4, 6, 6); scene.add(key);
    const rim = new THREE.DirectionalLight(0xB8DCC9, 0.8); rim.position.set(5, 2, -5); scene.add(rim);
    const mat = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.26, metalness: 0.05 });
    const shapes = [
      new THREE.Mesh(new THREE.SphereGeometry(1.35, 96, 96), mat(0xF6C431)),
      new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.9, 1.9), mat(0xB8DCC9)),
      new THREE.Mesh(new THREE.ConeGeometry(1.3, 2.4, 96), mat(0xF2C9C4)),
      new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.45, 64, 160), mat(0xF6C431))
    ];
    const holder = new THREE.Group();
    shapes.forEach((m, i) => { holder.add(m); m.visible = i === 0; if (i) m.scale.setScalar(0.001); });
    shapes[1].rotation.set(0.6, 0.7, 0);
    shapes[3].rotation.x = 0.5;
    scene.add(holder);
    const sc = document.createElement('canvas'); sc.width = sc.height = 128;
    const cx = sc.getContext('2d'); const gr = cx.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(0,0,0,.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); cx.fillStyle = gr; cx.fillRect(0, 0, 128, 128);
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.6), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = -1.9; shadow.scale.set(1, 0.5, 1);
    scene.add(shadow);

    let cur = 0, active = false;
    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    const resize = () => { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); const s2 = Math.min(1, camera.aspect * 0.9); holder.scale.setScalar(s2); shadow.scale.set(s2, 0.5 * s2, 1); };
    new ResizeObserver(resize).observe(canvas);
    resize();
    gsap.ticker.add(t => {
      if (!active) return;
      mouse.x += (mouse.tx - mouse.x) * 0.06; mouse.y += (mouse.ty - mouse.y) * 0.06;
      holder.rotation.y = mouse.x * 0.6;
      holder.rotation.x = mouse.y * 0.35;
      holder.position.y = Math.sin(t * 1.4) * 0.12;
      const m = shapes[cur];
      m.rotation.y += 0.008;
      if (cur === 1 || cur === 3) m.rotation.x += 0.004;
      shadow.material.opacity = 0.9 - holder.position.y;
      renderer.render(scene, camera);
    });
    return {
      active: v => { active = v; },
      mouse: (x, y) => { mouse.tx = x; mouse.ty = y; },
      show: i => {
        if (i === cur) return;
        const prev = shapes[cur], next = shapes[i];
        cur = i;
        gsap.killTweensOf([prev.scale, next.scale]);
        gsap.to(prev.scale, { x: 0.001, y: 0.001, z: 0.001, duration: 0.45, ease: 'back.in(1.8)', onComplete: () => { prev.visible = false; } });
        gsap.to(prev.rotation, { y: '+=2', duration: 0.45, ease: 'power2.in' });
        next.visible = true;
        gsap.fromTo(next.scale, { x: 0.001, y: 0.001, z: 0.001 }, { x: 1, y: 1, z: 1, duration: 1.2, delay: 0.3, ease: 'elastic.out(1, 0.55)' });
        gsap.from(next.rotation, { y: '-=2', duration: 1.2, delay: 0.3, ease: 'expo.out' });
      }
    };
  }

  const orbApi = reduce ? null : makeOrb($('.orb'));
  const proc3d = reduce ? null : makeProc3d($('.proc3d'));
  if (proc3d) html.classList.add('has-proc3d');
  if (orbApi) html.classList.add('has-3d');

  /* Gooey SVG fallback when WebGL isn't available */
  if (!orbApi && !reduce) {
    const bs = $$('.goo .b:not(.b0):not(.bm)');
    gsap.to('.goo .b0', { attr: { r: 230 }, duration: 3, ease: 'sine.inOut', yoyo: true, repeat: -1 });
    gsap.ticker.add(t => bs.forEach((b, i) => {
      const a = t * (0.4 + i * 0.12) + i * 1.6, r = 230 + i * 22;
      b.setAttribute('cx', 1180 + Math.cos(a) * r); b.setAttribute('cy', 430 + Math.sin(a * 1.2) * r * 0.7);
    }));
  }

  /* =========================================================
     Intro: loader → hero
     ========================================================= */
  const heroChars = $$('.hero__title .ch');
  const floaties = $$('.floaty');
  if (!reduce) {
    gsap.set(heroChars, { yPercent: 110, rotationX: -95, opacity: 0, transformPerspective: 900, transformOrigin: '50% 100% -30px' });
    gsap.set(['.hero__kicker', '.hero__lede', '.hero__ctas > *', '.hero__scroll', '.nav'], { autoAlpha: 0, y: 30 });
    gsap.set(floaties, { autoAlpha: 0, scale: 0.3, rotation: () => rnd(-60, 60) });
    gsap.set('.orb, .goo', { autoAlpha: 0, scale: 0.6 });
  }
  const heroIn = () => gsap.timeline()
    .to('.orb, .goo', { autoAlpha: 1, scale: 1, duration: 2, ease: 'expo.out' }, 0)
    .to(heroChars, { yPercent: 0, rotationX: 0, opacity: 1, stagger: 0.028, duration: 1.4 }, 0.1)
    .to('.nav', { autoAlpha: 1, y: 0 }, 0.5)
    .to('.hero__kicker', { autoAlpha: 1, y: 0 }, 0.3)
    .to(floaties, { autoAlpha: 1, scale: 1, rotation: 0, stagger: 0.12, duration: 1.6, ease: 'elastic.out(1, 0.55)' }, 0.6)
    .to(['.hero__lede', '.hero__ctas > *', '.hero__scroll'], { autoAlpha: 1, y: 0, stagger: 0.08 }, 0.8)
    .add(() => lenis && lenis.start(), 0.8);

  if (reduce || !loader) { unlock(); lenis && lenis.start(); }
  else {
    const num = $('.loader__num'), c = { v: 0 };
    gsap.timeline({ delay: 0.15 })
      .to('.lf-ring', { strokeDashoffset: 0, duration: 1.4, ease: 'power2.inOut' }, 0)
      .to('.lf-eye', { scale: 1, stagger: 0.1, duration: 0.7, ease: 'back.out(3)' }, 0.7)
      .to('.lf-smile', { strokeDashoffset: 0, duration: 0.9, ease: 'power2.out' }, 0.9)
      .to('.loader__words span', { y: 0, stagger: 0.08, duration: 0.9 }, 0.3)
      .to(c, { v: 100, duration: 1.9, ease: 'power2.inOut', onUpdate: () => { num.textContent = Math.round(c.v); } }, 0)
      .to('.loader__face', { rotation: 360, scale: 0.6, duration: 0.8, ease: 'expo.in' }, '+=0.05')
      .to('.loader__words span', { yPercent: -120, stagger: 0.05, duration: 0.6, ease: 'expo.in' }, '<')
      .to('.loader__count', { autoAlpha: 0, duration: 0.3 }, '<')
      .fromTo(loader, { clipPath: 'circle(150% at 50% 50%)' }, { clipPath: 'circle(0% at 50% 50%)', duration: 1.1, ease: 'expo.inOut' }, '-=0.2')
      .add(heroIn(), '-=0.7')
      .add(unlock, '-=2');
  }

  /* =========================================================
     Nav, menu, transitions, scramble
     ========================================================= */
  const nav = $('.nav');
  let menuOpen = false;
  ScrollTrigger.create({
    start: 0, end: 'max',
    onUpdate: self => {
      const y = self.scroll();
      nav.classList.toggle('is-scrolled', y > 40);
      if (!menuOpen) nav.classList.toggle('is-hidden', self.direction === 1 && y > 400);
    }
  });

  const burger = $('.nav__burger'), menu = $('#menu');
  const menuTl = gsap.timeline({ paused: true })
    .set(menu, { visibility: 'visible' })
    .to(menu, { clipPath: 'circle(150% at 92% 5%)', duration: 1, ease: 'expo.inOut' })
    .from('.menu__links a span', { yPercent: 110, rotationX: -80, stagger: 0.07, duration: 1 }, '-=0.45')
    .from('.menu__foot', { autoAlpha: 0, y: 20, duration: 0.6 }, '-=0.6');
  const toggleMenu = (open = !menuOpen) => {
    menuOpen = open;
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.setAttribute('aria-hidden', !open);
    if (open) { menuTl.timeScale(1).play(); lenis && lenis.stop(); nav.classList.remove('is-hidden'); }
    else { menuTl.timeScale(1.7).reverse(); lenis && lenis.start(); }
  };
  burger.addEventListener('click', () => toggleMenu());
  d.addEventListener('keydown', e => { if (e.key === 'Escape' && menuOpen) toggleMenu(false); });

  const curtain = $('.curtain');
  let busy = false;
  d.addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return;
    const href = a.getAttribute('href');
    if (!(a.hasAttribute('data-link') && href.startsWith('#'))) return;
    e.preventDefault();
    if (busy) return;
    if (menuOpen) toggleMenu(false);
    if (reduce) { goTo(href, true); return; }
    busy = true;
    const at = `${e.clientX || innerWidth / 2}px ${e.clientY || innerHeight / 2}px`;
    gsap.timeline({ onComplete: () => { busy = false; } })
      .fromTo(curtain, { clipPath: `circle(0% at ${at})` }, { clipPath: `circle(150% at ${at})`, duration: 0.9, ease: 'expo.inOut' })
      .add(() => { goTo(href, true); ScrollTrigger.update(); })
      .to(curtain, { clipPath: 'circle(0% at 50% 50%)', duration: 0.9, ease: 'expo.inOut' }, '+=0.12');
  });
  $('.foot__up')?.addEventListener('click', () => goTo('#top'));

  const GLYPHS = '!<>-_\\/[]{}=+*^?#ABCDEFGHIJKLMNOPQRSTUVWXYZ✳';
  $$('[data-scramble]').forEach(el => {
    const orig = el.textContent;
    let raf = 0;
    el.addEventListener('pointerenter', () => {
      cancelAnimationFrame(raf);
      let f = 0;
      const total = 22;
      const run = () => {
        el.textContent = [...orig].map((ch, i) => (ch === ' ' || i < (f / total) * orig.length) ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0]).join('');
        if (++f <= total) raf = requestAnimationFrame(run); else el.textContent = orig;
      };
      run();
    });
  });

  /* =========================================================
     Scroll scenes
     ========================================================= */
  const mm = gsap.matchMedia();

  if (!reduce) {
    /* ---- HERO: pinned, letters explode in 3D, sun swallows the screen ---- */
    const zoom = $('.zoom');
    const coverScale = () => (Math.hypot(innerWidth, innerHeight) / 100) * 1.08;
    const heroTl = gsap.timeline({
      scrollTrigger: {
        trigger: '.hero', start: 'top top', end: '+=140%', pin: true, scrub: 1, invalidateOnRefresh: true,
        onUpdate: self => orbApi && orbApi.scroll(self.progress),
        onToggle: self => orbApi && orbApi.active(self.isActive || self.progress < 1)
      }
    });
    heroTl
      .to(heroChars, {
        x: () => rnd(-innerWidth * 0.6, innerWidth * 0.6), y: () => rnd(-innerHeight * 0.7, innerHeight * 0.3),
        z: () => rnd(-900, 500), rotationX: () => rnd(-200, 200), rotationY: () => rnd(-200, 200), rotation: () => rnd(-90, 90),
        opacity: 0, ease: 'power2.in', duration: 1, stagger: { each: 0.006, from: 'random' }
      }, 0)
      .to(['.hero__kicker', '.hero__foot'], { y: -80, autoAlpha: 0, duration: 0.5, ease: 'power2.in' }, 0)
      .to(floaties, { yPercent: () => rnd(-500, -250), xPercent: () => rnd(-150, 150), rotation: () => rnd(-180, 180), scale: 1.6, autoAlpha: 0, duration: 0.8, ease: 'power2.in', stagger: 0.05 }, 0.05)
      .to('.hero__scroll', { autoAlpha: 0, duration: 0.2 }, 0)
      .fromTo(zoom, { scale: 0 }, { scale: coverScale, duration: 0.75, ease: 'power3.in' }, 0.55)
      .to('.goo', { scale: 2.5, autoAlpha: 0, duration: 0.8, ease: 'power2.in' }, 0.2);

    /* ---- MANIFESTO: 3D char fill + smiley that watches you ---- */
    const mChars = $$('.mline:not(.mline--out) .ch');
    const oChars = $$('.mline--out .ch');
    gsap.set([...mChars, ...oChars], { transformPerspective: 700, transformOrigin: '50% 100%' });
    gsap.fromTo(mChars, { rotationX: -70, opacity: 0.25 }, {
      rotationX: 0, opacity: 1, color: '#0B2E1F', stagger: 0.04, ease: 'none',
      scrollTrigger: { trigger: '.manifesto', start: 'top 80%', end: 'center 55%', scrub: 0.6 }
    });
    gsap.fromTo(oChars, { rotationY: 90, opacity: 0 }, {
      rotationY: 0, opacity: 1, color: '#FFF9E6', stagger: 0.04, ease: 'none',
      scrollTrigger: { trigger: '.mline--out', start: 'top 85%', end: 'top 45%', scrub: 0.6 }
    });
    gsap.from('.manifesto__foot > *', { y: 70, autoAlpha: 0, stagger: 0.15, scrollTrigger: { trigger: '.manifesto__foot', start: 'top 88%' } });
    gsap.fromTo('.manifesto__face', { rotation: -40, scale: 0.4 }, {
      rotation: 20, scale: 1, ease: 'none',
      scrollTrigger: { trigger: '.manifesto', start: 'top bottom', end: 'bottom top', scrub: true }
    });

    /* ---- Generic 3D char reveals ---- */
    $$('.services__title, .play__title, .cta__title, .contact__title').forEach(t => {
      const ch = $$('.ch', t);
      gsap.set(ch, { transformPerspective: 800, transformOrigin: '50% 100% -40px' });
      gsap.from(ch, { yPercent: 100, rotationX: -100, opacity: 0, stagger: 0.022, duration: 1.3, scrollTrigger: { trigger: t, start: 'top 85%' } });
    });
    gsap.from('.row', { y: 80, opacity: 0, rotationX: -30, transformPerspective: 900, transformOrigin: '50% 0%', stagger: 0.08, duration: 1.2, scrollTrigger: { trigger: '.svc-list', start: 'top 85%' } });
    gsap.from('.bigbtn', { scale: 0, rotation: -180, duration: 1.6, ease: 'elastic.out(1, 0.5)', scrollTrigger: { trigger: '.bigbtn', start: 'top 92%' } });
    gsap.from(['.contact__lede', '.contact__direct li'], { y: 40, autoAlpha: 0, stagger: 0.06, scrollTrigger: { trigger: '.contact', start: 'top 70%' } });
    gsap.from('.form', { rotationY: -25, rotationX: 10, z: -200, autoAlpha: 0, transformPerspective: 1200, duration: 1.6, scrollTrigger: { trigger: '.form', start: 'top 85%' } });

    /* ---- PROCESS: simple staggered cards ---- */
    gsap.from('.step', { y: 60, autoAlpha: 0, stagger: 0.12, duration: 1.1, scrollTrigger: { trigger: '.steps', start: 'top 85%' } });
    ScrollTrigger.create({ trigger: '.steps', start: 'top 85%', once: true, onEnter: () => $('.steps').classList.add('is-in') });

    /* ---- 3D CYLINDER ---- */
    const cyl = $('.cyl');
    const drum = $('.cyl__drum');
    const faces = $$('span', drum);
    cyl.classList.add('is-3d');
    const buildDrum = () => {
      const hgt = drum.offsetHeight || 120;
      const step = 360 / faces.length;
      const r = (hgt * faces.length) / (2 * Math.PI) * 1.05;
      faces.forEach((f, i) => { f.style.transform = `rotateX(${i * step}deg) translateZ(${r}px)`; });
      gsap.set(drum, { z: -r });
    };
    buildDrum();
    addEventListener('resize', buildDrum);
    gsap.fromTo(drum, { rotationX: 0 }, {
      rotationX: -540, ease: 'none',
      scrollTrigger: { trigger: cyl, start: 'top bottom', end: 'bottom top', scrub: 1 }
    });
    gsap.from('.cyl__scene', { rotationY: -35, scale: 0.7, autoAlpha: 0, duration: 1.6, scrollTrigger: { trigger: cyl, start: 'top 75%' } });

    /* ---- Velocity marquee ---- */
    const loops = $$('.mq').map(row => {
      const inner = $('.mq__in', row);
      inner.innerHTML += inner.innerHTML;
      const dir = Number(row.dataset.dir) || 1;
      const tw = dir > 0
        ? gsap.fromTo(inner, { xPercent: 0 }, { xPercent: -50, duration: 26, ease: 'none', repeat: -1 })
        : gsap.fromTo(inner, { xPercent: -50 }, { xPercent: 0, duration: 26, ease: 'none', repeat: -1 });
      return { tw, inner, skew: gsap.quickTo(inner, 'skewX', { duration: 0.6, ease: 'power3' }) };
    });
    ScrollTrigger.create({
      trigger: '.marquee', start: 'top bottom', end: 'bottom top',
      onUpdate: self => {
        const v = self.getVelocity(), dir = self.direction;
        loops.forEach(l => {
          l.tw.timeScale(dir * (1 + Math.min(Math.abs(v) / 300, 4)));
          gsap.to(l.tw, { timeScale: dir, duration: 1.2, ease: 'power2.out', overwrite: true });
          l.skew(clamp(-6, 6, v / -300));
        });
      }
    });
    ScrollTrigger.addEventListener('scrollEnd', () => loops.forEach(l => l.skew(0)));

    /* ---- Footer letters drop with a bounce ---- */
    const fws = $$('.fw');
    gsap.from(fws, {
      y: () => -innerHeight * 0.9, rotation: () => rnd(-50, 50), opacity: 0,
      duration: 1.7, ease: 'bounce.out', stagger: { each: 0.08, from: 'random' },
      scrollTrigger: { trigger: '.foot__word', start: 'top 95%' }
    });
  }

  /* ---- PLAYGROUND: throwable 3D stickers ---- */
  const field = $('.play__field');
  const stks = $$('.stk');
  if (hasDrag && field && !reduce) {
    $('.play').classList.add('is-physics');
    let z = 10;
    const place = () => {
      const fw = field.clientWidth, fh = field.clientHeight;
      stks.forEach((s, i) => {
        const cols = 3, cw = fw / cols, rh = fh / 3;
        const x = clamp(8, fw - s.offsetWidth - 8, (i % cols) * cw + rnd(0, Math.max(0, cw - s.offsetWidth)));
        const y = clamp(8, fh - s.offsetHeight - 8, Math.floor(i / cols) * rh + rnd(0, Math.max(0, rh - s.offsetHeight)));
        gsap.set(s, { x, y, rotation: rnd(-18, 18), transformPerspective: 700 });
      });
    };
    place();
    gsap.from(stks, {
      y: -700, rotation: () => rnd(-90, 90), duration: 1.6, ease: 'bounce.out', stagger: 0.1, immediateRender: true,
      scrollTrigger: { trigger: field, start: 'top 75%' }
    });
    stks.forEach(s => {
      const rx = gsap.quickTo(s, 'rotationX', { duration: 0.4, ease: 'power3' });
      const ry = gsap.quickTo(s, 'rotationY', { duration: 0.4, ease: 'power3' });
      Draggable.create(s, {
        type: 'x,y', bounds: field, inertia: hasInertia, edgeResistance: 0.7, zIndexBoost: false,
        onPress() { gsap.set(s, { zIndex: ++z }); gsap.to(s, { scale: 1.12, duration: 0.3, ease: 'back.out(3)' }); },
        onDrag() { ry(clamp(-45, 45, this.deltaX * 4)); rx(clamp(-45, 45, -this.deltaY * 4)); gsap.to(s, { rotation: `+=${this.deltaX * 0.4}`, duration: 0.3 }); },
        onRelease() { gsap.to(s, { scale: 1, rotationX: 0, rotationY: 0, duration: 1.2, ease: 'elastic.out(1, 0.4)' }); }
      });
    });
    let rt;
    addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(place, 200); });
  }

  /* ---- Footer letters: draggable ---- */
  if (hasDrag && !reduce) {
    $$('.fw:not(.fw--gap)').forEach(l => Draggable.create(l, {
      type: 'x,y', bounds: '.foot', inertia: hasInertia, edgeResistance: 0.8,
      onPress() { gsap.to(l, { scale: 1.15, rotation: rnd(-12, 12), duration: 0.3 }); },
      onRelease() { gsap.to(l, { scale: 1, duration: 0.8, ease: 'elastic.out(1, 0.4)' }); }
    }));
  }

  /* =========================================================
     Pointer-only magic: cursor, magnetics, hero parallax, services preview, 3D tilt
     ========================================================= */
  if (fine && !reduce) {
    html.classList.add('has-cursor');
    const cur = $('.cursor'), label = $('.cursor__label');
    const dx = gsap.quickTo('.cursor__dot', 'x', { duration: 0.1, ease: 'power3' });
    const dy = gsap.quickTo('.cursor__dot', 'y', { duration: 0.1, ease: 'power3' });
    const rx = gsap.quickTo('.cursor__ring', 'x', { duration: 0.5, ease: 'power3' });
    const ry = gsap.quickTo('.cursor__ring', 'y', { duration: 0.5, ease: 'power3' });
    addEventListener('pointermove', e => { dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY); }, { passive: true });
    d.addEventListener('pointerover', e => {
      const t = e.target, lab = t.closest('[data-cursor]');
      cur.classList.toggle('is-label', !!lab);
      label.textContent = lab ? lab.dataset.cursor : '';
      cur.classList.toggle('is-hover', !lab && !!t.closest('a, button, label, input, textarea, .stk, .fw'));
      cur.classList.toggle('on-light', !!t.closest('.manifesto, .marquee, .play, .contact > :first-child, .menu') || !!t.closest('.process'));
    });
    d.addEventListener('pointerleave', () => gsap.to(cur, { autoAlpha: 0, duration: 0.3 }));
    d.addEventListener('pointerenter', () => gsap.to(cur, { autoAlpha: 1, duration: 0.3 }));

    // Magnetic
    $$('[data-magnetic]').forEach(el => {
      const k = el.classList.contains('bigbtn') ? 0.5 : 0.38;
      const xTo = gsap.quickTo(el, 'x', { duration: 0.9, ease: 'elastic.out(1, 0.35)' });
      const yTo = gsap.quickTo(el, 'y', { duration: 0.9, ease: 'elastic.out(1, 0.35)' });
      const inner = $('.pill__txt', el) || $(':scope > span', el);
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        const x = e.clientX - (r.left + r.width / 2), y = e.clientY - (r.top + r.height / 2);
        xTo(x * k); yTo(y * k);
        if (inner) gsap.to(inner, { x: x * 0.15, y: y * 0.15, duration: 0.5, ease: 'power3' });
      });
      el.addEventListener('pointerleave', () => { xTo(0); yTo(0); if (inner) gsap.to(inner, { x: 0, y: 0, duration: 0.9, ease: 'elastic.out(1, 0.35)' }); });
    });

    // Hero: orb + floaties + title depth follow the mouse
    const hero = $('.hero');
    const fl = floaties.map((f, i) => ({ x: gsap.quickTo(f, 'x', { duration: 1.4, ease: 'power3' }), y: gsap.quickTo(f, 'y', { duration: 1.4, ease: 'power3' }), dpt: 30 + i * 22 }));
    const titleRX = gsap.quickTo('.hero__title', 'rotationX', { duration: 1.2, ease: 'power3' });
    const titleRY = gsap.quickTo('.hero__title', 'rotationY', { duration: 1.2, ease: 'power3' });
    const bm = $('.goo .bm');
    hero.addEventListener('pointermove', e => {
      const nx = e.clientX / innerWidth - 0.5, ny = e.clientY / innerHeight - 0.5;
      orbApi && orbApi.mouse(nx * 2, ny * 2);
      fl.forEach(f => { f.x(-nx * f.dpt * 2); f.y(-ny * f.dpt * 2); });
      titleRY(nx * 8); titleRX(-ny * 6);
      if (bm && !orbApi) { const s = Math.max(innerWidth / 1600, innerHeight / 900); gsap.to(bm, { attr: { cx: (e.clientX - (innerWidth - 1600 * s) / 2) / s, cy: (e.clientY - (innerHeight - 900 * s) / 2) / s }, duration: 1, ease: 'power3', overwrite: true }); }
    });
    gsap.set('.hero__title', { transformPerspective: 1400 });

    // Hero chars: hover jiggle
    heroChars.forEach(ch => ch.addEventListener('pointerenter', () => {
      if (ScrollTrigger.isScrolling()) return;
      gsap.timeline().to(ch, { yPercent: -16, rotationY: rnd(-40, 40), scaleY: 1.1, duration: 0.25, ease: 'power2.out' })
        .to(ch, { yPercent: 0, rotationY: 0, scaleY: 1, duration: 1, ease: 'elastic.out(1, 0.3)' });
    }));

    // Manifesto smiley: eyes follow cursor, face turns in 3D
    const face = $('.manifesto__face');
    const pupils = $$('.pupil');
    const fRX = gsap.quickTo(face, 'rotationX', { duration: 0.8, ease: 'power3' });
    const fRY = gsap.quickTo(face, 'rotationY', { duration: 0.8, ease: 'power3' });
    gsap.set(face, { transformPerspective: 700 });
    const pq = pupils.map(p => ({ x: gsap.quickTo(p, 'x', { duration: 0.3, ease: 'power3' }), y: gsap.quickTo(p, 'y', { duration: 0.3, ease: 'power3' }) }));
    addEventListener('pointermove', e => {
      const r = face.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const a = Math.atan2(e.clientY - cy, e.clientX - cx);
      const dist = Math.min(1, Math.hypot(e.clientX - cx, e.clientY - cy) / 400);
      pq.forEach(p => { p.x(Math.cos(a) * 14 * dist); p.y(Math.sin(a) * 14 * dist); });
      fRY(clamp(-35, 35, (e.clientX - cx) / 14)); fRX(clamp(-35, 35, -(e.clientY - cy) / 14));
    }, { passive: true });

    // Services: wipe direction + floating 3D preview
    const preview = $('.preview'), pvs = $$('.pv');
    const pX = gsap.quickTo(preview, 'x', { duration: 0.7, ease: 'power3' });
    const pY = gsap.quickTo(preview, 'y', { duration: 0.7, ease: 'power3' });
    const pR = gsap.quickTo(preview, 'rotation', { duration: 0.8, ease: 'power3' });
    const pRY = gsap.quickTo('.preview__inner', 'rotationY', { duration: 0.8, ease: 'power3' });
    gsap.set(preview, { xPercent: -50, yPercent: -50, scale: 0.4, autoAlpha: 0 });
    let lastX = 0, cur3 = -1, pz = 1;
    const list = $('.svc-list');
    list.addEventListener('pointermove', e => {
      pX(e.clientX); pY(e.clientY);
      const v = e.clientX - lastX; lastX = e.clientX;
      pR(clamp(-14, 14, v * 0.8)); pRY(clamp(-40, 40, v * 2.4));
    });
    list.addEventListener('pointerenter', e => { lastX = e.clientX; pX(e.clientX); pY(e.clientY); gsap.to(preview, { autoAlpha: 1, scale: 1, duration: 0.6, ease: 'back.out(1.7)' }); });
    list.addEventListener('pointerleave', () => { gsap.to(preview, { autoAlpha: 0, scale: 0.4, duration: 0.4, ease: 'power3.in' }); cur3 = -1; });
    $$('.row').forEach(row => {
      const dir = (e) => { const r = row.getBoundingClientRect(); return e.clientY < r.top + r.height / 2 ? '0%' : '100%'; };
      row.addEventListener('pointerenter', e => {
        row.style.setProperty('--o', dir(e));
        row.classList.add('is-on');
        const i = Number(row.dataset.i);
        if (i !== cur3) {
          cur3 = i;
          const pv = pvs[i];
          gsap.set(pv, { zIndex: ++pz });
          gsap.fromTo(pv, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.8, ease: 'expo.out' });
          gsap.fromTo($('svg', pv), { scale: 1.35, rotation: -6 }, { scale: 1, rotation: 0, duration: 1.1 });
        }
      });
      row.addEventListener('pointerleave', e => { row.style.setProperty('--o', dir(e)); row.classList.remove('is-on'); });
    });

    // 3D tilt: form, CTA title, cylinder scene, process shape
    const tilt = (el, max = 6, target = el) => {
      const rX = gsap.quickTo(target, 'rotationX', { duration: 0.9, ease: 'power3' });
      const rY = gsap.quickTo(target, 'rotationY', { duration: 0.9, ease: 'power3' });
      gsap.set(target, { transformPerspective: 1200 });
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        rY(((e.clientX - r.left) / r.width - 0.5) * max * 2);
        rX(-((e.clientY - r.top) / r.height - 0.5) * max * 2);
      });
      el.addEventListener('pointerleave', () => { rX(0); rY(0); });
    };
    tilt($('.form'), 4);
    tilt($('.cyl'), 14, $('.cyl__scene'));
    tilt($('.cta'), 5, $('.cta__title'));
  }

  /* ---------- Pill fill origin follows the pointer ---------- */
  $$('.pill').forEach(b => {
    const set = e => { const r = b.getBoundingClientRect(); b.style.setProperty('--x', `${e.clientX - r.left}px`); b.style.setProperty('--y', `${e.clientY - r.top}px`); };
    b.addEventListener('pointerenter', set);
    b.addEventListener('pointerleave', set);
  });

  if (d.fonts && d.fonts.ready) d.fonts.ready.then(() => ScrollTrigger.refresh());
  addEventListener('load', () => ScrollTrigger.refresh());
})();
