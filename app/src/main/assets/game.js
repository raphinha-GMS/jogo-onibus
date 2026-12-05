const $ = id => document.getElementById(id);
const renderer = new THREE.WebGLRenderer({antialias: true});
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87c5ee);
scene.fog = new THREE.Fog(0x87c5ee, 90, 260);
const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 400);
scene.add(new THREE.HemisphereLight(0xffffff, 0x556644, 1));
const sol = new THREE.DirectionalLight(0xffffff, 0.6);
sol.position.set(30, 60, 20);
scene.add(sol);

const mats = {};
const mat = c => mats[c] || (mats[c] = new THREE.MeshLambertMaterial({color: c}));
function caixa(w, h, d, cor, x, y, z, pai = scene) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(cor));
  m.position.set(x, y, z);
  pai.add(m);
  return m;
}

// ---- cidade: ruas em grade (fictícia) ----
const Q = 60, LIM = 150;
caixa(340, 0.1, 340, 0x6a9a55, 0, -0.1, 0);
for (let i = -2; i <= 2; i++) {
  caixa(14, 0.1, 314, 0x3a3f45, i * Q, -0.04, 0);
  caixa(314, 0.1, 14, 0x3a3f45, 0, -0.03, i * Q);
  for (let k = -150; k <= 150; k += 8) {
    caixa(0.25, 0.1, 3, 0xffe066, i * Q, 0.01, k);
    caixa(3, 0.1, 0.25, 0xffe066, k, 0.02, i * Q);
  }
}
const predios = [];
const cores = [0xe07a5f, 0xf2cc8f, 0x81b29a, 0xdfe7ee, 0x6d8fc7];
for (let i = -2; i < 2; i++) for (let j = -2; j < 2; j++) {
  for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) {
    const x = i * Q + 19 + a * 22, z = j * Q + 19 + b * 22;
    const h = 4 + Math.abs((i * 7 + j * 5 + a * 3 + b * 11) % 9);
    caixa(15, h, 15, cores[Math.abs(i + j * 2 + a + b * 3) % 5], x, h / 2, z);
    predios.push({x, z, r: 7.5});
  }
}

// ---- pontos de ônibus ----
const pontosBus = [
  {nome: 'São Francisco', x: 5, z: 30},
  {nome: 'Renascença', x: 90, z: 65},
  {nome: 'Ponta da Areia', x: -65, z: 90},
  {nome: 'Centro', x: -30, z: -55},
  {nome: 'Calhau', x: 115, z: -30}
];
pontosBus.forEach(p => {
  caixa(0.2, 3, 0.2, 0x333333, p.x, 1.5, p.z);
  caixa(1.6, 0.8, 0.2, 0x1d4f9c, p.x, 3.2, p.z);
});
const alvoMarca = caixa(1.5, 1.5, 1.5, 0xff3355, 0, 7, 0);

// ---- letreiro ----
function textura(txt) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 80;
  const g = c.getContext('2d');
  g.fillStyle = '#120d02'; g.fillRect(0, 0, 512, 80);
  g.fillStyle = '#ffb62e'; g.font = 'bold 48px sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(txt, 256, 42, 500);
  return new THREE.CanvasTexture(c);
}

// ---- ônibus (frente para +X) ----
function criarOnibus(faixa) {
  const g = new THREE.Group();
  caixa(11, 2.6, 2.5, 0xf3f5f7, 0, 1.8, 0, g);
  caixa(11.04, 0.35, 2.54, faixa, 0, 1.1, 0, g);
  caixa(10, 1, 2.56, 0x16222f, -0.3, 2.3, 0, g);
  caixa(0.1, 1.4, 2.3, 0x16222f, 5.52, 2.1, 0, g);
  const placa = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.4), new THREE.MeshBasicMaterial());
  placa.position.set(5.59, 2.9, 0);
  placa.rotation.y = Math.PI / 2;
  g.add(placa);
  const roda = new THREE.CylinderGeometry(0.55, 0.55, 0.35, 20);
  roda.rotateX(Math.PI / 2);
  for (const x of [3.4, -3.2]) for (const z of [-1.2, 1.2]) {
    const r = new THREE.Mesh(roda, mat(0x141414));
    r.position.set(x, 0.55, z);
    g.add(r);
  }
  // portas no lado direito (+Z)
  const portas = [4.3, 0.5].map(x => caixa(1.1, 2.1, 0.08, 0x2a3543, x, 1.6, 1.3, g));
  // setas: esquerda é -Z, direita é +Z
  const luz = z => [5.55, -5.55].map(x => caixa(0.12, 0.25, 0.35, 0xff9900, x, 1.1, z, g));
  const setaE = luz(-1.05), setaD = luz(1.05);
  scene.add(g);
  const o = {g, portas, setaE, setaD, placa, destino: null};
  mostrar(o, 'São Francisco', false, 0);
  return o;
}
function mostrar(o, destino, aberta, seta) {
  if (o.destino !== destino) {
    o.destino = destino;
    if (o.placa.material.map) o.placa.material.map.dispose();
    o.placa.material.map = textura(destino);
    o.placa.material.needsUpdate = true;
  }
  o.portas.forEach((p, i) => p.position.x = [4.3, 0.5][i] - (aberta ? 1 : 0));
  const pisca = Date.now() % 700 < 350;
  o.setaE.forEach(m => m.visible = seta === -1 && pisca);
  o.setaD.forEach(m => m.visible = seta === 1 && pisca);
}

const meu = criarOnibus(0x1d4f9c);
const est = {x: -10, z: 3.5, a: 0, v: 0, marcha: 0, porta: false, seta: 0, dest: 0, cam: 0};
let alvo = 1, passageiros = 0, pontos = 0;

// ---- controles ----
const aperto = {};
function segurar(id, nome) {
  const b = $(id);
  b.onpointerdown = e => { b.setPointerCapture(e.pointerId); aperto[nome] = true; b.classList.add('on'); };
  b.onpointerup = b.onpointercancel = () => { aperto[nome] = false; b.classList.remove('on'); };
}
segurar('esq', 'esq'); segurar('drt', 'drt'); segurar('acel', 'acel'); segurar('freio', 'freio'); segurar('buzina', 'buzina');
$('mais').onclick = () => est.marcha = Math.min(5, est.marcha + 1);
$('menos').onclick = () => est.marcha = Math.max(-1, est.marcha - 1);
$('porta').onclick = () => { if (Math.abs(est.v) < 0.5) est.porta = !est.porta; };
$('setaE').onclick = () => est.seta = est.seta === -1 ? 0 : -1;
$('setaD').onclick = () => est.seta = est.seta === 1 ? 0 : 1;
$('letreiro').onclick = () => est.dest = (est.dest + 1) % pontosBus.length;
$('camera').onclick = () => est.cam = (est.cam + 1) % 3;

// câmera livre: arrastar o dedo gira
let giro = 0, arrasto = null;
renderer.domElement.onpointerdown = e => arrasto = e.clientX;
renderer.domElement.onpointermove = e => { if (arrasto !== null) { giro += (e.clientX - arrasto) * 0.008; arrasto = e.clientX; } };
renderer.domElement.onpointerup = renderer.domElement.onpointercancel = () => arrasto = null;

let audio, osc;
function buzinar(liga) {
  if (liga && !osc) {
    audio = audio || new AudioContext();
    osc = audio.createOscillator();
    osc.type = 'square'; osc.frequency.value = 260;
    osc.connect(audio.destination); osc.start();
  } else if (!liga && osc) { osc.stop(); osc = null; }
}

// ---- online (MQTT por WebSocket, precisa de internet) ----
const eu = Math.random().toString(36).slice(2, 10);
const outros = {};
let cliente = null, topico = '', meuNome = '';
function entrar() {
  meuNome = $('nome').value.trim() || 'Motorista';
  const sala = $('sala').value.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!sala) { $('erro').textContent = 'Digite um código de sala.'; return; }
  if (typeof mqtt === 'undefined') { $('erro').textContent = 'Biblioteca online não carregou.'; return; }
  topico = 'onibusonline/v1/' + sala + '/';
  cliente = mqtt.connect('wss://broker.emqx.io:8084/mqtt', {clientId: 'bus_' + eu});
  $('rede').textContent = 'Conectando...';
  cliente.on('connect', () => cliente.subscribe(topico + '+'));
  cliente.on('offline', () => $('rede').textContent = 'Sem conexão');
  cliente.on('message', (t, dados) => {
    const id = t.split('/').pop();
    if (id === eu) return;
    let d;
    try { d = JSON.parse(dados); } catch (e) { return; }
    if (!d || ![d.x, d.z, d.a].every(Number.isFinite)) return;
    if (!outros[id]) {
      if (Object.keys(outros).length >= 8) return;
      outros[id] = criarOnibus(0xc0392b);
      outros[id].g.position.set(d.x, 0, d.z);
    }
    Object.assign(outros[id], {d, visto: Date.now()});
  });
  $('menu').hidden = true;
}
$('online').onclick = entrar;
$('solo').onclick = () => $('menu').hidden = true;
$('menu').hidden = false;
setInterval(() => {
  if (!cliente || !cliente.connected) return;
  cliente.publish(topico + eu, JSON.stringify({n: meuNome, x: est.x, z: est.z, a: est.a, p: est.porta, s: est.seta, d: est.dest}));
}, 100);
// o atributo hidden precisa vencer o display:flex do menu
const estilo = document.createElement('style');
estilo.textContent = '#menu[hidden]{display:none}';
document.head.append(estilo);

// ---- física e laço ----
const MAX = [4, 0, 5, 9, 13, 18, 23]; // m/s por marcha: R, N, 1..5
function passo(dt) {
  if (!$('menu').hidden) return;
  const m = est.marcha, max = MAX[m + 1], sentido = m < 0 ? -1 : 1;
  if (aperto.acel && m !== 0 && !est.porta && est.v * sentido < max) est.v += sentido * 4 * dt;
  else est.v -= est.v * 0.25 * dt;
  if (aperto.freio) est.v -= Math.sign(est.v) * Math.min(Math.abs(est.v), 10 * dt);
  const dir = (aperto.drt ? 1 : 0) - (aperto.esq ? 1 : 0);
  est.a -= dir * est.v / 7 * 0.55 * dt;
  const nx = est.x + Math.cos(est.a) * est.v * dt, nz = est.z - Math.sin(est.a) * est.v * dt;
  const bate = predios.some(p => Math.abs(nx - p.x) < p.r + 2 && Math.abs(nz - p.z) < p.r + 2);
  if (bate || Math.abs(nx) > LIM || Math.abs(nz) > LIM) est.v = 0;
  else { est.x = nx; est.z = nz; }

  // missão: parar no ponto e abrir as portas
  const p = pontosBus[alvo];
  if (est.porta && Math.hypot(est.x - p.x, est.z - p.z) < 10) {
    pontos += 10 + passageiros;
    passageiros = Math.floor(Math.random() * 30) + 5;
    alvo = (alvo + 1) % pontosBus.length;
  }
}

let antes = performance.now();
function quadro(agora) {
  const dt = Math.min(0.05, (agora - antes) / 1000);
  antes = agora;
  passo(dt);
  buzinar(!!aperto.buzina);
  meu.g.position.set(est.x, 0, est.z);
  meu.g.rotation.y = est.a;
  mostrar(meu, pontosBus[est.dest].nome, est.porta, est.seta);

  for (const id in outros) {
    const o = outros[id], d = o.d;
    if (Date.now() - o.visto > 5000) { scene.remove(o.g); delete outros[id]; continue; }
    o.g.position.lerp(new THREE.Vector3(d.x, 0, d.z), 0.25);
    o.g.rotation.y = d.a;
    mostrar(o, (pontosBus[d.d] || pontosBus[0]).nome, !!d.p, d.s);
  }
  if (cliente && cliente.connected)
    $('rede').textContent = 'Online: ' + [meuNome, ...Object.values(outros).map(o => String(o.d.n).slice(0, 12))].join(', ');

  const p = pontosBus[alvo];
  alvoMarca.position.set(p.x, 7, p.z);
  alvoMarca.rotation.y += dt * 2;
  $('vel').textContent = Math.round(Math.abs(est.v) * 3.6);
  $('marcha').textContent = est.marcha < 0 ? 'R' : est.marcha === 0 ? 'N' : est.marcha;
  $('missao').textContent = 'Vá até: ' + p.nome + ' (' + Math.round(Math.hypot(est.x - p.x, est.z - p.z)) + ' m)';
  $('pass').textContent = passageiros;
  $('pontos').textContent = pontos;
  $('porta').classList.toggle('on', est.porta);
  $('setaE').classList.toggle('on', est.seta === -1);
  $('setaD').classList.toggle('on', est.seta === 1);

  // câmeras: 0 atrás, 1 motorista, 2 livre
  const fx = Math.cos(est.a), fz = -Math.sin(est.a);
  if (est.cam === 0) {
    camera.position.set(est.x - fx * 18, 9, est.z - fz * 18);
    camera.lookAt(est.x + fx * 5, 2, est.z + fz * 5);
  } else if (est.cam === 1) {
    camera.position.set(est.x + fx * 5.8, 2.7, est.z + fz * 5.8);
    camera.lookAt(est.x + fx * 20, 2, est.z + fz * 20);
  } else {
    camera.position.set(est.x + Math.cos(giro) * 14, 5, est.z + Math.sin(giro) * 14);
    camera.lookAt(est.x, 1.5, est.z);
  }
  renderer.render(scene, camera);
  requestAnimationFrame(quadro);
}
function ajustar() {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', ajustar);
ajustar();
requestAnimationFrame(quadro);
