const C="family-outings-v28";
self.addEventListener("install",e=>{
  e.waitUntil(caches.open(C).then(c=>c.addAll(["./","manifest.json","icon.svg"])).then(()=>self.skipWaiting()));
});
self.addEventListener("activate",e=>{
  e.waitUntil(
    caches.keys()
      .then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k))))
      .then(()=>self.clients.claim())
  );
});
self.addEventListener("message",e=>{if(e.data==="SKIP_WAITING")self.skipWaiting();});
self.addEventListener("fetch",e=>{
  const req=e.request;
  if(req.method!=="GET")return;
  const url=new URL(req.url);
  const isHTML=req.mode==="navigate"||url.pathname.endsWith("/")||url.pathname.endsWith(".html");
  if(isHTML){
    // Network-first bypassing HTTP cache so updates/reset links always get fresh HTML
    e.respondWith(
      fetch(req,{cache:"no-store"}).then(r=>{
        const cp=r.clone();
        caches.open(C).then(c=>c.put("index.html",cp));
        return r;
      }).catch(()=>caches.match("index.html",{ignoreSearch:true}))
    );
    return;
  }
  if(url.origin===self.location.origin && /\/img\//.test(url.pathname)){
    // Cache-first for place images: immutable filenames, offline after first view
    e.respondWith(caches.match(req,{ignoreSearch:true}).then(hit=>hit||fetch(req).then(r=>{
      if(r&&r.ok){const cp=r.clone();caches.open(C).then(c=>c.put(req,cp));}
      return r;
    })));
    return;
  }
  e.respondWith(
    fetch(req).then(r=>{
      if(r&&r.ok&&url.origin===self.location.origin){const cp=r.clone();caches.open(C).then(c=>c.put(req,cp));}
      return r;
    }).catch(()=>caches.match(req,{ignoreSearch:true}))
  );
});
