(function (root) {
  'use strict';
  const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function ringContains(point, ring) {
    const [x,y] = point; let inside = false;
    for (let i=0,j=ring.length-1; i<ring.length; j=i++) {
      const [ax,ay]=ring[j], [bx,by]=ring[i];
      const cross=(x-ax)*(by-ay)-(y-ay)*(bx-ax);
      const length=Math.hypot(bx-ax,by-ay);
      if (length>0 && Math.abs(cross)/length<1e-9 && x>=Math.min(ax,bx)-1e-9 && x<=Math.max(ax,bx)+1e-9 && y>=Math.min(ay,by)-1e-9 && y<=Math.max(ay,by)+1e-9) return 2;
      if ((ay>y)!==(by>y) && x<(bx-ax)*(y-ay)/(by-ay)+ax) inside=!inside;
    }
    return inside ? 1 : 0;
  }
  function polygonContains(point, rings) {
    const outer=ringContains(point,rings[0]); if (!outer) return false;
    for (const hole of rings.slice(1)) if (ringContains(point,hole)) return false;
    return true;
  }
  function contains(point, geometry) {
    const polys=geometry.type==='Polygon'?[geometry.coordinates]:geometry.type==='MultiPolygon'?geometry.coordinates:[];
    return polys.some(p=>polygonContains(point,p));
  }
  function boundaryDistance(point, geometry) {
    const polys=geometry.type==='Polygon'?[geometry.coordinates]:geometry.coordinates;
    const sx=111320*Math.cos(point[1]*Math.PI/180), sy=111320; let best=Infinity;
    for (const poly of polys) for (const ring of poly) for (let i=1;i<ring.length;i++) {
      const a=[(ring[i-1][0]-point[0])*sx,(ring[i-1][1]-point[1])*sy];
      const b=[(ring[i][0]-point[0])*sx,(ring[i][1]-point[1])*sy];
      const dx=b[0]-a[0],dy=b[1]-a[1],den=dx*dx+dy*dy;
      const t=den?Math.max(0,Math.min(1,-(a[0]*dx+a[1]*dy)/den)):0;
      best=Math.min(best,Math.hypot(a[0]+t*dx,a[1]+t*dy));
    }
    return best;
  }
  function locate(point, features) {
    if (!Array.isArray(point)||point.length!==2||point.some(x=>!Number.isFinite(x))) return {matches:[],nearBoundary:false};
    const matches=features.filter(f=>contains(point,f.geometry));
    return {matches,nearBoundary:matches.some(f=>boundaryDistance(point,f.geometry)<50)};
  }
  function phoneHref(phone) { const n=String(phone||'').replace(/\D/g,''); return n.length===10?'tel:+1'+n:null; }
  const api={escapeHTML,ringContains,contains,boundaryDistance,locate,phoneHref};
  root.PrecinctCore=api;
  if (typeof module==='object'&&module.exports) module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
