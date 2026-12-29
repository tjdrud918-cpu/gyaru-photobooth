// 파일을 고치면 VERSION도 바꿔야 태블릿에 새 버전이 적용된다
const VERSION='booth-lang1';
const FILES=["/", "/frames/1.webp", "/frames/2.webp", "/frames/3.webp", "/frames/4.webp", "/frames/5.webp", "/frames/6.webp", "/icons/180.png", "/icons/192.png", "/icons/512.png", "/icons/mask.png", "/leo.webp", "/manifest.webmanifest", "/qrcode.js", "/st/cake.webp", "/st/gem.webp", "/st/glass.webp", "/st/glitter.webp", "/st/heart.webp", "/st/lips.webp", "/st/spike.webp", "/st/star.webp", "/st/tiara.webp", "/st/zheart.webp", "/st/zstar.webp", "/start.webp", "/fonts/bagel-fat-one-korean-400-normal.woff2", "/fonts/bagel-fat-one-latin-400-normal.woff2", "/fonts/jua-korean-400-normal.woff2", "/fonts/jua-latin-400-normal.woff2", "/fonts/gaegu-korean-700-normal.woff2", "/fonts/gaegu-latin-700-normal.woff2", "/fonts/rubik-cyrillic.woff2", "/fonts/nunito-cyrillic.woff2", "/fonts/zcool-kuaile-ui.woff2"];
self.addEventListener('install',e=>{e.waitUntil(caches.open(VERSION).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==VERSION).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.pathname.startsWith('/api/'))return;
  if(u.origin!==location.origin)return;
  if(e.request.mode==='navigate'){e.respondWith(fetch(e.request).catch(()=>caches.match('/')));return}
  e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)));
});
