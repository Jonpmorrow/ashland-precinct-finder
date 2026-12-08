/* Ashland County precinct finder. No address analytics, persistence or query-string sharing. */
(async function () {
  'use strict';
  const $=id=>document.getElementById(id), C=window.PrecinctCore, h=C.escapeHTML;
  const form=$('address-form'),input=$('address'),searchButton=$('search-button'),status=$('search-status'),options=$('address-options'),select=$('precinct-select');
  let data,map,geoLayer,marker,selectedId=null,layerById=new Map(),searchSequence=0;
  const normal={color:'#387867',weight:1.25,fillColor:'#75b99c',fillOpacity:.12};
  const highlighted={color:'#126052',weight:2.5,fillColor:'#64ac90',fillOpacity:.35};
  function say(message,error=false){status.className='status'+(error?' error':'');status.textContent=message;}
  function emptyResults(title,message){$('representatives').innerHTML=`<div class="empty-state"><span class="empty-icon" aria-hidden="true">⌖</span><h2>${h(title)}</h2><p>${h(message)}</p></div>`;}
  function safeLink(url,label,cls=''){return `<a class="${cls}" href="${h(url)}" target="_blank" rel="noopener">${h(label)}</a>`;}
  function fallback(party){
    const p=data.metadata.partyContacts[party];
    return `<div class="party-fallback"><strong>County party contact · ${party==='republican'?'party office':'party chair'}</strong><span>For missing contacts or roster updates.</span><div class="links">${p.phone?`<a href="${h(C.phoneHref(p.phone))}">${h(p.phone)}</a>`:''}<a href="mailto:${h(p.email)}">Email county party</a>${safeLink(p.url,'Party website ↗')}</div></div>`;
  }
  function card(party,p){
    const title=party==='republican'?'Republican':'Democratic',phone=C.phoneHref(p.phone);
    return `<article class="rep-card ${party}"><div class="party-tag">${title}</div><h3 class="rep-name">${h(p.name||'No member listed')}</h3><p class="rep-role">County central committee · 2026 roster</p>${p.name?(phone?`<a class="contact-link" href="${h(phone)}">Call ${h(p.phone)}</a>`:'<p class="unavailable">Direct phone not supplied in the roster.</p>'):'<p class="unavailable">The source member cell is blank. Vacancy status has not been confirmed.</p>'}<p class="unavailable">Direct email not supplied in the roster.</p>${fallback(party)}</article>`;
  }
  function renderSelection(feature,{nearBoundary=false,address=false}={}){
    const p=feature.properties;
    $('representatives').innerHTML=`<p class="selection-kicker">YOUR PRECINCT CONNECTIONS</p><h2 class="selection-title">${h(p.name)}</h2><p class="selection-note">${address?'Approximate address match in the 2024 reference map.':'Selected from the 2024 reference map.'} Listed terms end in 2030.</p>${nearBoundary?'<div class="near-boundary">This address match is within 50 metres of a mapped boundary. Verify your precinct with the <a href="https://lookup.boe.ohio.gov/vtrapp/ashland/pollfinder.aspx" target="_blank" rel="noopener">Board of Elections</a>.</div>':''}${card('republican',p.republican)}${card('democratic',p.democratic)}<p class="record-source">Source: Ashland County Board of Elections, workbooks received December 1, 2026; 2026 sheets. <a href="sources.html" target="_blank" rel="noopener">Review source details ↗</a></p>`;
  }
  function choose(feature,settings={}){
    selectedId=feature.id;select.value=feature.id;
    for(const [id,l] of layerById)l.setStyle(id===selectedId?highlighted:normal);
    const layer=layerById.get(feature.id);if(layer){layer.bringToFront();if(settings.zoom!==false)map.fitBounds(layer.getBounds(),{padding:[35,35],maxZoom:14,animate:false});}
    renderSelection(feature,settings);
  }
  function preview(p){
    const rows=['republican','democratic'].map(party=>{const r=p[party],office=data.metadata.partyContacts[party];return `<section><b>${party==='republican'?'Republican':'Democratic'}</b><p>${h(r.name||'No member listed')}</p><small>${h(r.phone||(r.name?'Direct phone not supplied':'Vacancy not confirmed'))}</small>${!r.phone?`<small>County party: ${h(office.phone||office.email)}</small>`:''}</section>`;}).join('');
    return `<div><h3>${h(p.name)}</h3>${rows}<small style="margin-top:10px">Click for full contact details</small></div>`;
  }
  function geocode(address){
    return new Promise((resolve,reject)=>{
      const callback='ashlandGeocode_'+Date.now()+'_'+Math.random().toString(36).slice(2),script=document.createElement('script');let done=false;
      const clean=()=>{clearTimeout(timer);script.remove();delete window[callback];};
      const finish=(error,result)=>{if(done)return;done=true;clean();error?reject(error):resolve(result);};
      window[callback]=result=>finish(null,result);
      const params=new URLSearchParams({address,benchmark:'Public_AR_Current',format:'jsonp',callback});
      script.src='https://geocoding.geo.census.gov/geocoder/locations/onelineaddress?'+params.toString();
      script.onerror=()=>finish(new Error('The Census address service could not be reached. Select a precinct or click the map.'));
      const timer=setTimeout(()=>finish(new Error('Address search took too long. Please try again or use the precinct selector.')),18000);
      document.head.appendChild(script);
    });
  }
  function clearAddressMarker(){if(marker){marker.remove();marker=null;}}
  function plotCandidate(match){
    const point=[Number(match.coordinates.x),Number(match.coordinates.y)],result=C.locate(point,data.features);
    if(!result.matches.length){say('This address matched outside the mapped Ashland County precincts. Check the city and ZIP, or use the official BOE lookup.',true);emptyResults('Outside the mapped county','No Ashland representative was assigned. Search an Ashland County address or choose a precinct.');return;}
    clearAddressMarker();options.replaceChildren();
    marker=L.circleMarker([point[1],point[0]],{radius:7,weight:3,color:'white',fillColor:'#165e55',fillOpacity:1}).addTo(map);
    const pop=document.createElement('span');pop.textContent='Approximate address location';marker.bindPopup(pop);
    if(result.matches.length>1){
      selectedId=null;select.value='';for(const layer of layerById.values())layer.setStyle(normal);
      $('representatives').innerHTML='<h2 class="selection-title">Boundary match</h2><p class="selection-note">This point touches more than one precinct. Confirm your precinct with the Board of Elections before relying on a representative assignment.</p>';
      say('The address match touches a precinct boundary. Choose a candidate below to review it, then verify with the BOE.',true);
      for(const feature of result.matches){const b=document.createElement('button');b.type='button';b.textContent=feature.properties.name;b.addEventListener('click',()=>choose(feature,{nearBoundary:true,address:true}));options.append(b);}
      map.setView([point[1],point[0]],15,{animate:false});return;
    }
    choose(result.matches[0],{nearBoundary:result.nearBoundary,address:true,zoom:false});
    map.setView([point[1],point[0]],14,{animate:false});
    say('Approximate match: '+match.matchedAddress+'. Check the marker and confirm your current precinct with the BOE.');
  }
  form.addEventListener('submit',async e=>{
    e.preventDefault();const address=input.value.trim();if(!address)return;
    if(!data){say('Precinct data is still loading. Please try again shortly.',true);return;}
    const seq=++searchSequence;searchButton.disabled=true;searchButton.textContent='Searching…';options.replaceChildren();say('Looking up your address with the U.S. Census geocoder…');
    clearAddressMarker();selectedId=null;select.value='';for(const layer of layerById.values())layer.setStyle(normal);
    $('representatives').innerHTML='<div class="empty-state"><h2>Finding your precinct…</h2><p>Your previous selection has been cleared while this address is checked.</p></div>';
    try{
      const response=await geocode(address);if(seq!==searchSequence)return;
      const candidates=(response.result?.addressMatches||[]).filter(m=>m.coordinates&&Number.isFinite(Number(m.coordinates.x))&&Number.isFinite(Number(m.coordinates.y)));
      if(!candidates.length){say('No address match was found. Include the street number, city, OH and ZIP, or select your precinct below.',true);emptyResults('No address match','Try a complete street address, choose a precinct or click the map.');return;}
      if(candidates.length===1){plotCandidate(candidates[0]);return;}
      say('More than one address matched. Choose the correct address:');
      emptyResults('Choose your address','Select the correct address from the results above to see its precinct.');
      candidates.forEach(match=>{const b=document.createElement('button');b.type='button';b.textContent=match.matchedAddress;b.addEventListener('click',()=>plotCandidate(match));options.append(b);});
    }catch(error){if(seq===searchSequence){say(error.message,true);emptyResults('Address search unavailable','The precinct selector and map are still available.');}}
    finally{if(seq===searchSequence){searchButton.disabled=false;searchButton.innerHTML='Find precinct <span aria-hidden="true">→</span>';}}
  });
  select.addEventListener('change',()=>{const feature=data.features.find(f=>f.id===select.value);if(feature){++searchSequence;searchButton.disabled=false;searchButton.textContent='Find precinct →';clearAddressMarker();options.replaceChildren();say('');choose(feature);}});
  $('reset-map').addEventListener('click',()=>map.fitBounds(geoLayer.getBounds(),{padding:[22,22],animate:false}));
  try{
    const response=await fetch('data/precincts.geojson');if(!response.ok)throw new Error('Precinct data could not be loaded.');data=await response.json();
    if(!Array.isArray(data.features)||data.features.length!==39)throw new Error('Precinct data failed its coverage check.');
    select.replaceChildren(new Option('Select a precinct…',''));
    [...data.features].sort((a,b)=>a.properties.name.localeCompare(b.properties.name,undefined,{numeric:true})).forEach(f=>select.add(new Option(f.properties.name,f.id)));select.disabled=false;
    if(!window.L)throw new Error('The map library could not be loaded.');
    map=L.map('map',{scrollWheelZoom:false,zoomControl:true,tapTolerance:15});
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors'}).on('tileerror',()=>{$('map-error').hidden=false;$('map-error').textContent='The street background is temporarily unavailable. Precinct outlines and the selector still work.';}).addTo(map);
    geoLayer=L.geoJSON(data,{style:normal,onEachFeature:(feature,layer)=>{
      layerById.set(feature.id,layer);layer.bindTooltip(preview(feature.properties),{className:'preview',sticky:true,direction:'auto',opacity:1});
      layer.on('mouseover',()=>{layer.setStyle(highlighted);layer.bringToFront();});
      layer.on('mouseout',()=>layer.setStyle(feature.id===selectedId?highlighted:normal));
      layer.on('click',()=>{++searchSequence;searchButton.disabled=false;searchButton.textContent='Find precinct →';clearAddressMarker();options.replaceChildren();say('');layer.closeTooltip();choose(feature);});
    }}).addTo(map);
    map.fitBounds(geoLayer.getBounds(),{padding:[22,22],animate:false});map.setMaxBounds(geoLayer.getBounds().pad(.7));$('reset-map').disabled=false;
    L.control.scale({imperial:true,metric:false,position:'bottomleft'}).addTo(map);
    if(window.ResizeObserver)new ResizeObserver(()=>map.invalidateSize({pan:false})).observe($('map'));
  }catch(error){say('The app could not finish loading. Please refresh the page or use the official BOE lookup.',true);$('map-error').hidden=false;$('map-error').textContent=error.message;searchButton.disabled=true;select.disabled=true;}
})();
