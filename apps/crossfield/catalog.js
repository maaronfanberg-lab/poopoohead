'use strict';
let activeResult=null;let catalog='audius',catalogTrack=null,requestId=0,playbackId=0,loading=null,decoded=null,remotePlaying=null;
const catStatus=$('catalogStatus'),results=$('trackResults'),names={all:'all three catalogs',audius:'Audius',archive:'Internet Archive',commons:'Wikimedia Commons'};
const plainText=x=>String(x||'').replace(/<[^>]*>/g,'').trim();
function pdLicense(v){return (Array.isArray(v)?v:[v]).some(x=>{let t=String(x||'').trim().toLowerCase();return /^(public domain|public domain mark(?: 1\.0)?|cc0(?: 1\.0)?|cc0-1\.0|pd|pd-mark|cc_0|cc0_1_0)$/.test(t)||/^https?:\/\/(?:www\.)?creativecommons\.org\/publicdomain\/(?:zero|mark)\/1\.0\/?(?:\?.*)?$/.test(t)})}
async function json(url,options={}){const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),14000);try{let r=await fetch(url,{...options,signal:ctrl.signal});if(!r.ok){let e=Error('Service returned HTTP '+r.status);e.status=r.status;throw e;}let data=await r.json();if(data.error)throw Error(data.error.info||'Catalog error');return data}finally{clearTimeout(timer)}}
const titleOrder=new Intl.Collator("en",{sensitivity:"base",numeric:true});
function row(track){
  let b=document.createElement('div');b.style.cssText='padding:12px 0;border-top:1px solid #343a36;display:flex;gap:10px;align-items:center';
  let info=document.createElement('div');info.style.cssText='flex:1;min-width:0';
  let title=document.createElement('b');title.textContent=track.title||'Untitled recording';title.style.overflowWrap='anywhere';
  let details=document.createElement('div');details.className='small';details.textContent=[track.artist,track.provider,track.eligible?'Public domain / CC0':'Catalog result · playback not verified'].filter(Boolean).join(' · ');info.append(title,details);b.append(info);
  if(track.eligible&&track.url){let btn=document.createElement('button');btn.textContent='Play';btn.style.flexShrink='0';btn.onclick=()=>selectCatalog(track,b,btn);info.style.cursor='pointer';info.onclick=()=>selectCatalog(track,b,btn);b.append(btn)}
  else if(track.page){let link=document.createElement('a');link.textContent=track.provider==='Audius'?'Open in Audius':'Track info';link.href=track.page;link.target='_blank';link.rel='noopener noreferrer';link.style.cssText='flex-shrink:0;border:1px solid #555e58;border-radius:8px;padding:9px 10px;text-decoration:none;font-size:12px';b.append(link)}
  b.dataset.playable=track.eligible&&track.url?'yes':'no';b.hidden=$('playableOnly').checked&&b.dataset.playable!=='yes';b.dataset.title=track.title||'Untitled recording';const before=Array.from(results.children).find(r=>titleOrder.compare(b.dataset.title,r.dataset.title)<0);results.insertBefore(b,before||null);
}
// Public read-only API: no API key, app account, or authentication headers.
const audiusHosts=['https://api.audius.co/v1','https://discoveryprovider.audius.co/v1'];
async function searchAudius(q){
  let lastError;
  for(const host of audiusHosts){
    const u=new URL(host+(q?'/tracks/search':'/tracks/trending'));
    if(q)u.searchParams.set('query',q);u.searchParams.set('app_name','Crossfield');u.searchParams.set('limit','50');
    try{
      const data=await json(u,{credentials:'omit'});
      if(!Array.isArray(data.data))throw Error('Unexpected Audius response');
      return data.data.map(t=>{
        const eligible=Boolean(t.id&&pdLicense(t.license)&&!t.is_stream_gated&&t.is_streamable!==false&&t.access?.stream!==false&&!t.stream_conditions);
        const path=t.permalink||('/'+encodeURIComponent(t.user?.handle||'')+'/'+encodeURIComponent(t.id));
        const page=path.startsWith('https://audius.co/')?path:'https://audius.co'+(path.startsWith('/')?path:'/'+path);
        return {title:t.title,artist:t.user?.name||t.user?.handle,eligible,page,url:eligible?host+'/tracks/'+encodeURIComponent(t.id)+'/stream?app_name=Crossfield':null,provider:'Audius'};
      });
    }catch(e){
      lastError=e;
      // Fail over only for network/server outages, not access or rate limits.
      if(e.status&&e.status<500&&e.status!==404)throw e;
    }
  }
  throw lastError||Error('Audius unavailable');
}
async function searchArchive(q){let safe=q.replace(/[\\":(){}\[\]^~*?]/g,' ').trim();let query='mediatype:audio AND (licenseurl:"https://creativecommons.org/publicdomain/zero/1.0/" OR licenseurl:"http://creativecommons.org/publicdomain/zero/1.0/" OR licenseurl:"https://creativecommons.org/publicdomain/mark/1.0/" OR licenseurl:"http://creativecommons.org/publicdomain/mark/1.0/") AND ("'+safe+'")';let u=new URL('https://archive.org/advancedsearch.php');u.searchParams.set('q',query);['identifier','title','creator','licenseurl'].forEach(k=>u.searchParams.append('fl[]',k));u.searchParams.set('rows','30');u.searchParams.set('output','json');let j=await json(u);return (j.response?.docs||[]).filter(t=>pdLicense(t.licenseurl)).map(t=>({title:t.title,artist:Array.isArray(t.creator)?t.creator.join(', '):t.creator,id:t.identifier,eligible:true,collection:true,page:'https://archive.org/details/'+encodeURIComponent(t.identifier)}))}
async function archiveFiles(track){
  let j=await json('https://archive.org/metadata/'+encodeURIComponent(track.id));
  if(!pdLicense(j.metadata?.licenseurl))return [];
  return (j.files||[]).filter(f=>/\.mp3$/i.test(f.name)&&f.private!=='true'&&Number(f.size||0)<=48*1024*1024&&(!f.licenseurl||pdLicense(f.licenseurl))).slice(0,6).map(f=>({title:f.title||f.name,artist:track.artist,eligible:true,page:track.page,url:'https://archive.org/download/'+encodeURIComponent(track.id)+'/'+f.name.split('/').map(encodeURIComponent).join('/')}));
}
async function archiveTracks(q){const collections=await searchArchive(q);const batches=await Promise.allSettled(collections.slice(0,8).map(archiveFiles));return batches.flatMap(b=>b.status==='fulfilled'?b.value:[])}
const starterTitles=['File:Maple leaf rag - played by Scott Joplin 1916 V2.ogg','File:Pleasant Moments Piano Roll.ogg','File:Hot Lips.ogg',"File:Bee's Knees.ogg",'File:W.C. Handy -Ole miss rag 1917.ogg'];
async function searchCommons(q,starter=false){
  let u=new URL('https://commons.wikimedia.org/w/api.php');
  let ps={action:'query',prop:'imageinfo|videoinfo',viprop:'derivatives',iiprop:'url|mime|extmetadata|size',iiextmetadatafilter:'LicenseShortName|LicenseUrl|Copyrighted|Artist',format:'json',origin:'*',...(starter?{titles:starterTitles.join('|')}:{generator:'search',gsrsearch:q+' filetype:audio',gsrnamespace:'6',gsrlimit:'45'})};
  Object.entries(ps).forEach(([k,v])=>u.searchParams.set(k,v));
  let j;try{j=await json(u)}catch(e){u.searchParams.set('prop','imageinfo');u.searchParams.delete('viprop');j=await json(u)}
  return Object.values(j.query?.pages||{}).flatMap(t=>{let i=t.imageinfo?.[0],m=i?.extmetadata||{};if(!i?.url||!(i.mime?.startsWith('audio/')||i.mime==='application/ogg')||Number(i.size||0)>48*1024*1024||!(pdLicense(m.LicenseShortName?.value)||pdLicense(m.LicenseUrl?.value))||String(m.Copyrighted?.value).toLowerCase()==='true')return [];return [{title:t.title.replace(/^File:/,'').replace(/\.(ogg|oga|mp3|wav|flac|opus)$/i,''),artist:plainText(m.Artist?.value).slice(0,120),eligible:true,page:i.descriptionurl,url:i.url,alternates:mp3Alternates(t)}]});
}
const providers={commons:searchCommons,archive:archiveTracks,audius:searchAudius};
function eligibleTracks(tracks){return tracks.filter(t=>t.eligible&&t.url)}
async function searchAll(q){
  const rid=++requestId;results.replaceChildren();catStatus.textContent=(q?'Searching ':'Browsing ')+names[catalog]+' without a personal API key…';
  const selected=catalog==='all'?['commons','archive','audius']:[catalog];let pending=selected.length,found=0,shown=0,failed=0,audiusCount=null,audiusEligible=0;const seen=new Set(),errors=[];
  await Promise.all(selected.map(async provider=>{
    try{
      let raw=await providers[provider](q);if(rid!==requestId)return;
      let tracks=eligibleTracks(raw);
      if(provider==='audius'){audiusCount=raw.length;audiusEligible=tracks.length;}
      for(const t of (provider==='audius'?raw:tracks)){let key=t.url||t.page;if(!key||seen.has(key))continue;seen.add(key);row({...t,provider:names[provider]});shown++;if(t.eligible&&t.url)found++}
    }catch(e){if(rid===requestId){failed++;errors.push(names[provider]+': '+(e.status===429?'public API busy; retry later':e.status===401||e.status===403?'public access unavailable':e.message||'unavailable'))}}
    finally{if(rid===requestId){
      pending--;
      const audiusNote=audiusCount!==null?' Audius: '+audiusCount+' matches, '+audiusEligible+' verified public-domain/CC0.':'';
      catStatus.textContent=pending?shown+' results · searching '+pending+' more catalog'+(pending===1?'':'s')+'…':(shown?shown+' results · '+found+' playable · A–Z.':failed===selected.length?'Catalog search unavailable.':'No matches found.')+audiusNote+(errors.length?' '+errors.join(' · ')+'.':'')+(found?'':' No direct-play recordings in these results. Try another search, Archive, Wikimedia, or your own audio.');
    }}
  }));
}
async function showStarter(){const rid=++requestId;results.replaceChildren();catStatus.textContent='Loading starter recordings…';try{let tracks=eligibleTracks(await searchCommons('',true));if(rid!==requestId)return;tracks.forEach(t=>row({...t,provider:'Wikimedia Commons'}));catStatus.textContent=tracks.length?tracks.length+' starter recordings · A–Z · tap Play':'No starter recordings available. Try a broader search.'}catch(e){if(rid===requestId)catStatus.textContent='Starter catalog unavailable. Search another catalog or open your own audio file.'}}
document.querySelectorAll('[data-catalog]').forEach(b=>b.onclick=()=>{catalog=b.dataset.catalog;$('findPlayable').textContent=catalog==='audius'?'Browse trending on Audius':'Browse starter recordings';requestId++;document.querySelectorAll('[data-catalog]').forEach(x=>x.classList.toggle('active',x===b));results.replaceChildren();if($('musicQuery').value.trim())$('musicSearch').requestSubmit();else if(catalog==='audius')searchAll('');else catStatus.textContent='Search '+names[catalog]+' for playable recordings.'});
$('musicSearch').onsubmit=e=>{e.preventDefault();let q=$('musicQuery').value.trim();if(q)searchAll(q)};
function mp3Alternates(t){
  return (t.videoinfo?.[0]?.derivatives||[]).filter(d=>d.src&&/audio\/(mpeg|mp4)|\.mp3(?:$|\?)/i.test((d.type||'')+' '+d.src)).map(d=>new URL(d.src,'https://commons.wikimedia.org').href);
}
function fmt(s){return Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0')}
function playbackStatus(message){$('status').textContent=message;$('trackPlaybackStatus').textContent=message;$('catalogPlaybackStatus').textContent=message;if(activeResult){const play=activeResult.button;if(/^Preparing|^Loading/.test(message)){play.textContent='Loading…';play.disabled=true}else if(/^Playing /.test(message)){play.textContent='Playing';play.disabled=true}else{play.textContent='Play';play.disabled=false}}}
function cancelCatalogPlayback(){++playbackId;if(loading){loading.abort();loading=null}if(remotePlaying){clearInterval(remotePlaying.timer);remotePlaying=null}}
function clearCatalog(){cancelCatalogPlayback();catalogTrack=null;decoded=null;$('nowPlaying').hidden=true;if(activeResult){activeResult.button.disabled=false;activeResult.button.textContent='Play';activeResult=null}$('catalogPlaybackStatus').textContent=''}
function selectCatalog(t,row,button){if(!t.eligible||!t.url)return;if(activeResult){activeResult.button.disabled=false;activeResult.button.textContent='Play'}activeResult={row,button};catalogTrack=t;playCatalog(t)}
async function loadAudio(t,controller){
  let lastError;const urls=[...new Set([...(t.alternates||[]),t.url])];
  for(const url of urls){try{
    const response=await fetch(url,{signal:controller.signal,mode:'cors',credentials:'omit'});
    if(!response.ok)throw Error('HTTP '+response.status);
    const max=48*1024*1024;
    if(Number(response.headers.get('content-length'))>max)throw Error('Recording exceeds 48 MB');
    let data;
    if(response.body?.getReader){const reader=response.body.getReader(),chunks=[];let n=0;try{while(true){const {done,value}=await reader.read();if(done)break;n+=value.byteLength;if(n>max){await reader.cancel();throw Error('Recording exceeds 48 MB')}chunks.push(value)}data=new Uint8Array(n);let offset=0;for(const chunk of chunks){data.set(chunk,offset);offset+=chunk.length}data=data.buffer}finally{reader.releaseLock()}}
    else{data=await response.arrayBuffer();if(data.byteLength>max)throw Error('Recording exceeds 48 MB')}
    if(controller.signal.aborted)throw Error('Loading canceled');
    return await ctx.decodeAudioData(data);
  }catch(e){if(controller.signal.aborted)throw e;lastError=e}}
  throw lastError||Error('No playable stream');
}
function startDecoded(t,b,offset=0){
  if(ctx.state!=='running'){playbackStatus('Audio is ready. Tap Play again to start.');$('playTrack').disabled=false;$('play').disabled=false;$('stop').disabled=true;return}
  const n=ctx.createBufferSource();n.buffer=b;n.connect(graph.input);
  const state={node:n,buffer:b,started:ctx.currentTime-offset,timer:null};
  remotePlaying=state;source=n;
  const tick=()=>{if(remotePlaying!==state)return;const elapsed=Math.min(b.duration,Math.max(0,ctx.currentTime-state.started));$('seek').value=elapsed/b.duration*1000;$('nowTime').textContent=fmt(elapsed)+' / '+fmt(b.duration)};
  n.onended=()=>{if(remotePlaying!==state)return;halt();$('seek').value=1000;$('nowTime').textContent=fmt(b.duration)+' / '+fmt(b.duration);playbackStatus('Track ended · tap Play to replay')};
  n.start(0,Math.min(offset,Math.max(0,b.duration-.01)));state.timer=setInterval(tick,200);tick();
  $('play').disabled=true;$('playTrack').disabled=true;$('stop').disabled=false;$('stopTrack').disabled=false;playbackStatus('Playing '+t.title+' through Crossfield');
}
async function playCatalog(t){
  if(!t?.eligible||!t.url)return;
  halt();const id=++playbackId;const controller=new AbortController();loading=controller;catalogTrack=t;fileBuffer=null;fileInput.value='';
  $('nowPlaying').hidden=false;$('nowTitle').textContent=t.title;$('nowTime').textContent='';$('seek').value=0;$('playTrack').disabled=true;$('play').disabled=true;$('stop').disabled=false;$('stopTrack').disabled=false;
  playbackStatus('Preparing '+t.title+'…');
  const timeout=setTimeout(()=>controller.abort('timeout'),45000);
  try{
    await init();if(id!==playbackId)return;
    mode='music';applyMode();
    let b=decoded?.track===t?decoded.buffer:null;
    if(!b){playbackStatus('Loading and decoding recording…');b=await loadAudio(t,controller)}
    if(id!==playbackId)return;if(controller.signal.aborted)throw Error('Loading timed out');
    decoded={track:t,buffer:b};
    startDecoded(t,b);
  }catch(e){if(id!==playbackId)return;const timedOut=controller.signal.aborted;const reason=e.message||'unsupported audio format';halt();playbackStatus(timedOut?'Recording load timed out. Try another track.':'Could not load this recording: '+reason+'. Try another playable track or your own file.')}
  finally{clearTimeout(timeout);if(loading===controller)loading=null}
}
$('playTrack').onclick=()=>{if(catalogTrack)playCatalog(catalogTrack)};
$('stopTrack').onclick=()=>{halt();playbackStatus('Stopped')};
$('seek').onchange=()=>{if(!remotePlaying||!catalogTrack)return;const b=remotePlaying.buffer,t=catalogTrack,offset=Number($('seek').value)/1000*b.duration;halt();startDecoded(t,b,offset)};
$('findPlayable').onclick=()=>{if(catalog==='audius'){ $('musicQuery').value='';searchAll('');}else showStarter()};
$('playableOnly').onchange=()=>{for(const el of results.children)el.hidden=$('playableOnly').checked&&el.dataset.playable!=='yes';};
searchAll('');
