// Kunduz müşteri 3B görüntüleyici (C1, 2026-12-20). Sahne: Kunduz Tasarım → Çıktı → 3B bağlantı (js/musteri3b.js) ile çıkan sahne.glb.
// Hareketli gruplar glb'de userData.kunduz_hareket taşır: { takim, tip: 'kapak' | 'cekmece', kapali: {p, r}, acik: {p, r} } (js/sahne3d.js).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const K = window.KUNDUZ_3B, KOD = (location.pathname.match(/([a-z0-9]{6,16})\/?(index\.html)?$/) ?? [])[1] ?? '';
const WA = '905472101994', WA_YAZI = '0547 210 19 94';

document.body.innerHTML = `
<header><img src="${K.lib}logo.svg" alt="Kunduz Mobilya"></header>
<main id="sahne"><div id="yukleniyor"><span>3B tasarım yükleniyor…</span><i><b></b></i></div></main>
<nav id="gorunum" aria-label="Görünüm">
  <button type="button" data-g="kapali" aria-pressed="true">Kapalı</button>
  <button type="button" data-g="acik" aria-pressed="false">Açık</button>
  <button type="button" data-g="ic" aria-pressed="false">İç görünüm</button>
  <button type="button" data-g="olcu" aria-pressed="false">Ölçülü</button>
</nav>
<p id="ipucu">Parmağınızla çevirin, iki parmakla yakınlaştırın. Kapağa ya da çekmeceye dokunun: açılır, kapanır. Bir yeri değiştirmek isterseniz "Değişiklik iste".</p>
<div id="notBar" hidden><span id="notIpucu">Değiştirmek istediğiniz yere dokunun</span><button type="button" id="notGonder" disabled>Gönder</button><button type="button" id="notKapat" aria-label="Kapat">×</button></div>
<div id="notKart" hidden><b id="notBaslik"></b><small id="notYer"></small><textarea id="notYazi" rows="3" maxlength="300" placeholder="Ne değişsin? Ör. bu raf olmasın, kapak daha açık renk olsun"></textarea>
  <div><button type="button" id="notSil">Sil</button><button type="button" id="notTamam">Kaydet</button></div></div>
<div id="notListe" hidden><div class="nl-bas"><b>Müşterinin değişiklik notları</b><button type="button" id="notListeKapat" aria-label="Kapat">×</button></div><ol id="notListeIc"></ol></div>
<footer>
  <button type="button" id="notAc">Değişiklik iste</button>
  <a class="wa" href="https://wa.me/${WA}?text=${encodeURIComponent(`Merhaba, 3B tasarım${KOD ? ` (${KOD})` : ''} hakkında yazıyorum.`)}" target="_blank" rel="noopener">WhatsApp ile yazın · ${WA_YAZI}</a>
  <small>Tasarım önizlemesidir; renk ve doku ekranda farklı görünebilir.</small>
</footer>`;

const kap = document.getElementById('sahne');
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
kap.prepend(renderer.domElement);
const sahne = new THREE.Scene(); sahne.background = new THREE.Color('#F4F1EA');
const pm = new THREE.PMREMGenerator(renderer); sahne.environment = pm.fromScene(new RoomEnvironment(), .04).texture; sahne.environmentIntensity = .35;
sahne.add(new THREE.HemisphereLight('#ffffff', '#b9b2a4', 1.2));
const gunes = new THREE.DirectionalLight('#ffffff', 1.5); gunes.castShadow = true; gunes.shadow.mapSize.set(2048, 2048); gunes.shadow.bias = -.0005;
sahne.add(gunes, gunes.target);
const kamera = new THREE.PerspectiveCamera(45, 1, .05, 100);
const kontrol = new OrbitControls(kamera, renderer.domElement);
Object.assign(kontrol, { enableDamping: true, dampingFactor: .08, screenSpacePanning: true, maxPolarAngle: Math.PI * .49, minDistance: .4 });

const hareketli = [];   // { o, h, t, hedef }
let mobilya = null, duvarlar = [], odaOrta = new THREE.Vector3(), mod = 'kapali';

function boyutla() {
  const w = kap.clientWidth, h = kap.clientHeight;
  renderer.setSize(w, h); kamera.aspect = w / h; kamera.updateProjectionMatrix();
}
function kadrajla() {
  const b = new THREE.Box3().setFromObject(mobilya), c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3());
  const t = Math.tan(THREE.MathUtils.degToRad(kamera.fov / 2));
  const u = Math.max(s.y / 2 / t, s.x / 2 / (t * kamera.aspect)) * 1.16 + s.z / 3;   // çevresinde ölçü yazılarına yer kalsın
  kontrol.target.copy(c); kamera.position.set(c.x + u * .18, c.y + u * .12, c.z + u);
  kontrol.maxDistance = u * 2.5;
  const az = Math.atan2(kamera.position.x - c.x, kamera.position.z - c.z);   // önden en çok ~80° yana dönülür (arkaya, duvarın dışına geçilmez)
  kontrol.minAzimuthAngle = az - 1.4; kontrol.maxAzimuthAngle = az + 1.4;
  const r = Math.max(s.x, s.y, 2);
  Object.assign(gunes.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: .1, far: 20 }); gunes.shadow.camera.updateProjectionMatrix();
  gunes.position.set(c.x + 1.5, c.y + 3.5, c.z + 3); gunes.target.position.copy(c);
  kontrol.update();
}
// Kameranın önüne geçen duvar gizlenir (müşteri dolabı her açıdan görsün)
function duvarGizle() {
  const k = kamera.position;
  duvarlar.forEach(({ o, b }) => {
    const s = b.getSize(new THREE.Vector3()), ince = s.x < s.z ? 'x' : 'z';
    const alt = b.getCenter(new THREE.Vector3())[ince] < odaOrta[ince];
    o.visible = alt ? k[ince] > b.max[ince] : k[ince] < b.min[ince];
  });
}

const surec = 0.55;   // açılma süresi (sn)
const kolay = t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
function uygula(x) {
  const a = kolay(x.t), K0 = x.h.kapali, A = x.h.acik;
  x.o.position.set(...K0.p.map((v, i) => v + (A.p[i] - v) * a));
  x.o.rotation.set(...K0.r.map((v, i) => v + (A.r[i] - v) * a));
}
function takimAyarla(takim, acik) { hareketli.filter(x => x.h.takim === takim).forEach(x => x.hedef = acik ? 1 : 0); }
function modSec(m) {
  mod = m;
  document.querySelectorAll('#gorunum button').forEach(b => b.setAttribute('aria-pressed', b.dataset.g === m));
  hareketli.forEach(x => {
    x.o.visible = !((m === 'ic' || m === 'olcu') && x.h.tip === 'kapak');   // iç görünüm ve ölçülü: kapaklar kalkar, çekmeceler kapalı durur (programdaki 'kapaksız' gibi)
    x.hedef = m === 'acik' ? 1 : 0;
  });
  olcuGrup.visible = m === 'olcu'; olcuYazilar.forEach(y => y.el.hidden = m !== 'olcu');
}
// Ölçülü görünüm (Haki 2026-12-22): her dolabın eni (üstte), boyu ve derinliği; içeride bölme genişlikleri ve raf araları (net, cm).
// Veri dolap grubunun userData.kunduz_olcu'sunda (js/musteri3b.js); çizgiler dolabın ön düzleminde, yazılar ekranda (her karede yeri hesaplanır).
const olcuGrup = new THREE.Group(), olcuYazilar = [];
olcuGrup.visible = false; olcuGrup.renderOrder = 10;
const cmYaz = mm => String(Math.round(mm) / 10).replace('.', ',');
function olcuKur() {
  const mat = new THREE.LineBasicMaterial({ color: '#7A3420', depthTest: false, transparent: true }), nokta = [];
  const cizgi = (o, a, b, yazi, ana) => {   // a, b: dolap içi mm [x, y, z]; uçlarda küçük dik çizgi
    const A = o.localToWorld(new THREE.Vector3(...a.map(v => v / 1000))), B = o.localToWorld(new THREE.Vector3(...b.map(v => v / 1000)));
    const yon = B.clone().sub(A).normalize(), dik = Math.abs(yon.y) > .9 ? new THREE.Vector3(1, 0, 0).transformDirection(o.matrixWorld) : new THREE.Vector3(0, 1, 0), u = .012;
    nokta.push(A, B, A.clone().addScaledVector(dik, -u), A.clone().addScaledVector(dik, u), B.clone().addScaledVector(dik, -u), B.clone().addScaledVector(dik, u));
    const el = document.createElement('span'); el.className = 'olcu-yazi' + (ana ? ' ana' : ''); el.textContent = yazi; el.hidden = true; kap.appendChild(el);
    olcuYazilar.push({ el, p: A.clone().add(B).multiplyScalar(.5) });
  };
  mobilya.updateMatrixWorld(true);
  const D = []; mobilya.traverse(o => { if (o.userData.kunduz_olcu && !o.userData.kunduz_olcu.ek) D.push({ o, v: o.userData.kunduz_olcu, b: new THREE.Box3().setFromObject(o).expandByScalar(.03) }); });
  // sağında aynı boyda dolap varsa boy ve derinlik o dolapta yazılır (yan yana dolaplarda yazılar üst üste binmesin)
  const sagKomsu = ({ o, v }) => { const P = o.localToWorld(new THREE.Vector3((v.w + 40) / 1000, (v.y0 + v.h / 2) / 1000, v.d / 2000));
    return D.some(x => x.o !== o && x.b.containsPoint(P) && Math.abs(x.v.h + x.v.y0 - v.h - v.y0) < 5); };
  D.forEach(X => {
    const { o, v } = X, { y0, w, h, d } = v, on = d + 40, sag = !sagKomsu(X);
    cizgi(o, [0, y0 + h + 60, on], [w, y0 + h + 60, on], cmYaz(w) + ' cm', true);                       // en (üstte)
    if (sag) cizgi(o, [w + 50, y0, on], [w + 50, y0 + h, on], cmYaz(h) + ' cm', true);                  // boy (sağda)
    if (sag) cizgi(o, [w, y0 + h + 60, 0], [w, y0 + h + 60, d], 'derinlik ' + cmYaz(d), true);         // derinlik (üst sağ kenar)
    (v.ic ?? []).forEach(b => {
      const bw = b.x1 - b.x0, ust = y0 + (b.goz.length ? b.goz.at(-1)[1] : h);   // gözler dolabın tabanından (yerden yükseklik eklenir)
      if (bw > 120) cizgi(o, [b.x0, ust - 50, on], [b.x1, ust - 50, on], cmYaz(bw));                     // bölme genişliği (en üst gözde)
      b.goz.forEach(([a, c]) => { if (c - a > 90) cizgi(o, [b.x0 + Math.min(70, bw / 4), y0 + a, on], [b.x0 + Math.min(70, bw / 4), y0 + c, on], cmYaz(c - a)); });   // raf arası
    });
  });
  olcuGrup.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(nokta), mat));
  sahne.add(olcuGrup);
}
// Değişiklik notları (Haki 2026-12-22): müşteri 'Değişiklik iste' → istediği yere dokunur → numaralı iğne + kısa not; 'Gönder' bütün notları
// tek WhatsApp mesajı yapar. Yer kendiliğinden yazılır (dolap no, bölme, göz, kapak / çekmece). Notlar bu telefonda saklanır (sayfa yenilense de durur).
let notModu = false, notlar = [], acikNot = null;
const NOT_ANAHTAR = 'kunduz3b-not-' + KOD, $n = id => document.getElementById(id);
// Notlar bağlantıyla da gelir (Haki 2026-12-22: 'iğneleri ben de göreyim'): mesajdaki bağlantının sonunda #n=… (iğne yeri mm + yer + not).
// Böyle açılan sayfa salt okunur: iğneler ve not listesi görünür, bu telefondaki notlara karışmaz.
const b64 = { yaz: t => btoa(String.fromCharCode(...new TextEncoder().encode(t))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''),
  oku: t => new TextDecoder().decode(Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))) };
const gelenNot = (() => { const m = location.hash.match(/[#&]n=([\w-]+)/); if (!m) return null;
  try { return JSON.parse(b64.oku(m[1])).map(([p, yer, yazi]) => ({ p: new THREE.Vector3(...p.map(v => v / 1000)), yer, yazi })); } catch { return null; } })();
const salt = !!gelenNot;
if (salt) notlar = gelenNot;
else try { notlar = JSON.parse(localStorage.getItem(NOT_ANAHTAR) ?? '[]').map(n => ({ ...n, p: new THREE.Vector3(...n.p) })); } catch { notlar = []; }
const notBaglanti = () => location.origin + location.pathname + '#n=' + b64.yaz(JSON.stringify(notlar.map(n => [n.p.toArray().map(v => Math.round(v * 1000)), n.yer, n.yazi])));
const notSakla = () => { if (salt) return; try { localStorage.setItem(NOT_ANAHTAR, JSON.stringify(notlar.map(n => ({ ...n, el: undefined, p: n.p.toArray() })))); } catch {} };
function yerTarifi(vur) {
  let hareket = null, d = null;
  for (let o = vur.object; o; o = o.parent) { if (!hareket && o.userData.kunduz_hareket) hareket = o.userData.kunduz_hareket; if (o.userData.kunduz_olcu) { d = o; break; } }
  if (!d) return 'Tasarım';
  const v = d.userData.kunduz_olcu, L = d.worldToLocal(vur.point.clone()).multiplyScalar(1000), y = L.y - v.y0, P = [v.no ? `${v.no}. dolap` : 'Dolap'];
  if (v.ek) return P[0] + ' (dolgu / kapama)';
  const i = (v.ic ?? []).findIndex(b => L.x >= b.x0 - 10 && L.x <= b.x1 + 10), b = v.ic?.[i];
  if (b && v.ic.length > 1) P.push(`soldan ${i + 1}. bölme`);
  if (hareket) P.push(hareket.tip === 'cekmece' ? 'çekmece' : 'kapak');
  else if (b) { const g = b.goz.findIndex(([a, c]) => y >= a - 15 && y <= c + 15); if (g >= 0 && b.goz.length > 1) P.push(`üstten ${b.goz.length - g}. göz`); }
  else if (L.x < 30 || L.x > v.w - 30) P.push(L.x < v.w / 2 ? 'sol yan' : 'sağ yan');
  else if (y > v.h - 60) P.push('üst');
  return P.join(', ');
}
function igneKur(n) {
  n.el = document.createElement('button'); n.el.type = 'button'; n.el.className = 'igne'; n.el.onclick = () => salt ? listeAc(true) : notDuzenle(n); kap.appendChild(n.el);
}
function notlariYaz() {
  notlar.forEach((n, i) => { if (!n.el) igneKur(n); n.el.textContent = i + 1; n.el.setAttribute('aria-label', `${i + 1}. değişiklik: ${n.yer}`); });
  $n('notGonder').disabled = !notlar.length; $n('notGonder').textContent = notlar.length ? `Gönder (${notlar.length})` : 'Gönder';
  $n('notAc').textContent = salt ? `Müşterinin notları (${notlar.length})` : notlar.length ? `Değişiklik iste (${notlar.length})` : 'Değişiklik iste';
  $n('notIpucu').textContent = notlar.length ? 'Başka yere dokunun ya da gönderin' : 'Değiştirmek istediğiniz yere dokunun';
  notSakla();
}
function notEkle(p, yer) { const n = { p, yer, yazi: '' }; notlar.push(n); notlariYaz(); notDuzenle(n, true); }
function notDuzenle(n, yeni = false) {
  acikNot = { n, yeni }; $n('notBaslik').textContent = `${notlar.indexOf(n) + 1}. değişiklik`; $n('notYer').textContent = n.yer;
  $n('notYazi').value = n.yazi; $n('notSil').textContent = yeni ? 'Vazgeç' : 'Sil'; $n('notKart').hidden = false; $n('notYazi').focus();
}
function notKapat(sil) {
  if (!acikNot) return; const { n } = acikNot;
  if (sil || !$n('notYazi').value.trim()) { n.el?.remove(); notlar.splice(notlar.indexOf(n), 1); } else n.yazi = $n('notYazi').value.trim();
  acikNot = null; $n('notKart').hidden = true; notlariYaz();
}
function notModuAc(ac) { notModu = ac; $n('notBar').hidden = !ac; document.body.classList.toggle('not-modu', ac); if (!ac) notKapat(false); notlariYaz(); }
function notMesaji() {
  return `Merhaba, 3B tasarım${KOD ? ` (${KOD})` : ''} için değişiklik isteklerim:\n` + notlar.map((n, i) => `${i + 1}) ${n.yer}: ${n.yazi}`).join('\n')
    + `\n\nİğnelerin yeri (3B): ${notBaglanti()}`;
}
// Salt okunur not listesi (bağlantıyla açılınca): altta bütün notlar; iğneye dokununca yeniden açılır
function listeAc(ac) {
  $n('notListe').hidden = !ac;
  if (ac) $n('notListeIc').innerHTML = notlar.map((n, i) => `<li><b>${i + 1}</b><span><small></small><em></em></span></li>`).join('');
  if (ac) [...$n('notListeIc').children].forEach((li, i) => { li.querySelector('small').textContent = notlar[i].yer; li.querySelector('em').textContent = notlar[i].yazi; });
}
kap.appendChild($n('notBar'));   // şerit 3B alanının üstünde
$n('notAc').onclick = () => salt ? listeAc(true) : notModuAc(true);
$n('notListeKapat').onclick = () => listeAc(false);
$n('notKapat').onclick = () => notModuAc(false);
$n('notTamam').onclick = () => notKapat(false);
$n('notSil').onclick = () => notKapat(true);
$n('notGonder').onclick = () => { notKapat(false); if (notlar.length) window.open(`https://wa.me/${WA}?text=${encodeURIComponent(notMesaji())}`, '_blank', 'noopener'); };
notlar.forEach(igneKur); notlariYaz(); if (salt) listeAc(true);
const _v = new THREE.Vector3();
function igneYerlestir() {
  if (!notlar.length) return; const r = kap.getBoundingClientRect();
  notlar.forEach(n => { if (!n.el) return; _v.copy(n.p).project(kamera); const gor = _v.z < 1;
    n.el.style.display = gor ? '' : 'none'; if (gor) n.el.style.transform = `translate(${(_v.x + 1) / 2 * r.width}px, ${(1 - _v.y) / 2 * r.height}px) translate(-50%, -100%)`; });
}
function olcuYerlestir() {
  if (mod !== 'olcu') return;
  const r = kap.getBoundingClientRect();
  olcuYazilar.forEach(y => { _v.copy(y.p).project(kamera); const gor = _v.z < 1;
    y.el.style.display = gor ? '' : 'none'; if (gor) y.el.style.transform = `translate(${(_v.x + 1) / 2 * r.width}px, ${(1 - _v.y) / 2 * r.height}px) translate(-50%, -50%)`; });
}
document.querySelectorAll('#gorunum button').forEach(b => b.onclick = () => modSec(b.dataset.g));

// Dokunma: kısa ve yerinde (sürüklemeden) dokunuş bir kapağı / çekmeceyi açar ya da kapatır
const isin = new THREE.Raycaster(), nokta = new THREE.Vector2();
let bas = null;
renderer.domElement.addEventListener('pointerdown', e => { bas = { x: e.clientX, y: e.clientY, t: performance.now() }; });
renderer.domElement.addEventListener('pointerup', e => {
  if (!bas || !mobilya || Math.hypot(e.clientX - bas.x, e.clientY - bas.y) > 8 || performance.now() - bas.t > 450) return;
  const r = renderer.domElement.getBoundingClientRect();
  nokta.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
  sahne.updateMatrixWorld(); kamera.updateMatrixWorld();
  isin.setFromCamera(nokta, kamera);
  const gorunur = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  const vur = isin.intersectObject(mobilya, true).find(v => gorunur(v.object));
  if (notModu) { if (acikNot) notKapat(false); else if (vur) notEkle(vur.point.clone(), yerTarifi(vur)); return; }
  for (let o = vur?.object; o; o = o.parent) {
    const h = o.userData.kunduz_hareket;
    if (h) { const x = hareketli.find(y => y.o === o); takimAyarla(h.takim, x.hedef < .5); return; }
  }
});

new GLTFLoader().load(K.sahne, gltf => {
  const kok = gltf.scene;
  mobilya = kok.getObjectByName('kunduz_mobilya') ?? kok;
  const oda = kok.getObjectByName('kunduz_oda');
  mobilya.traverse(o => {
    if (o.isMesh) { o.castShadow = o.receiveShadow = true; if (o.material?.transparent) o.castShadow = false; }
    const h = o.userData.kunduz_hareket; if (h) hareketli.push({ o, h, t: 0, hedef: 0 });
  });
  if (oda) {
    oda.traverse(o => { if (o.isMesh) o.receiveShadow = true; });
    odaOrta = new THREE.Box3().setFromObject(oda).getCenter(new THREE.Vector3());
    oda.traverse(o => { if (o.isMesh && o.userData.rol === 'duvar') duvarlar.push({ o, b: new THREE.Box3().setFromObject(o) }); });
  }
  sahne.add(kok); boyutla(); kadrajla(); olcuKur();
  document.getElementById('yukleniyor').remove();
  document.body.classList.add('hazir');
}, ilerleme => {
  if (ilerleme.total) document.querySelector('#yukleniyor b').style.width = (ilerleme.loaded / ilerleme.total * 100) + '%';
}, hata => {
  document.querySelector('#yukleniyor span').textContent = 'Tasarım yüklenemedi. Bağlantıyı yeniden açmayı deneyin.';
  console.error(hata);
});

// Telefon yan çevrilince (yatay / dikey değişince) dolap yeni ekrana yeniden sığdırılır; yatayda yazılar dolabın üstüne biner (goster.css)
let yatayMi = innerWidth > innerHeight;
addEventListener('resize', () => { boyutla(); const y = innerWidth > innerHeight; if (y !== yatayMi) { yatayMi = y; if (mobilya) kadrajla(); } });
boyutla();
const ilerlet = dt => hareketli.forEach(x => { if (x.t !== x.hedef) { x.t = x.hedef > x.t ? Math.min(x.hedef, x.t + dt / surec) : Math.max(x.hedef, x.t - dt / surec); uygula(x); } });
let son = performance.now();
renderer.setAnimationLoop(() => {
  const simdi = performance.now(), dt = Math.min(.1, (simdi - son) / 1000); son = simdi;
  ilerlet(dt); kontrol.update(); duvarGizle();
  renderer.render(sahne, kamera); olcuYerlestir(); igneYerlestir();
});
// ekran bekçisi (testler/ekran.mjs) için: görünmez tarayıcıda kare dönmez, hareket elle ilerletilir
window.KUNDUZ_3B.durum = () => ({ hazir: !!mobilya, hareketli: hareketli.length, takim: new Set(hareketli.map(x => x.h.takim)).size, mod,
  acik: hareketli.filter(x => x.t > .99).length, gizli: hareketli.filter(x => !x.o.visible).length });
window.KUNDUZ_3B.modSec = modSec;
window.KUNDUZ_3B.olculer = () => olcuYazilar.map(y => y.el.textContent);
window.KUNDUZ_3B.not = { ac: notModuAc, mesaj: notMesaji, baglanti: notBaglanti, salt, liste: () => [...document.querySelectorAll('#notListeIc li')].map(li => li.textContent), sayi: () => notlar.length, temizle: () => { notlar.forEach(n => n.el?.remove()); notlar = []; notlariYaz(); } };
window.KUNDUZ_3B.ilerlet = sn => { for (let i = 0; i < sn * 20; i++) ilerlet(.05); };
