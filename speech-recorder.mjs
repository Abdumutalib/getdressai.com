async function pcm(blob){
  const context=new AudioContext();
  let decoded;
  try{decoded=await context.decodeAudioData(await blob.arrayBuffer());}finally{await context.close();}
  const frames=Math.min(240000,Math.ceil(decoded.duration*16000));
  const offline=new OfflineAudioContext(1,frames,16000);
  const source=offline.createBufferSource();source.buffer=decoded;source.connect(offline.destination);source.start();
  const samples=(await offline.startRendering()).getChannelData(0);
  const bytes=new ArrayBuffer(44+2*samples.length),view=new DataView(bytes);
  const str=(offset,value)=>[...value].forEach((c,i)=>view.setUint8(offset+i,c.charCodeAt(0)));
  str(0,'RIFF');view.setUint32(4,bytes.byteLength-8,true);str(8,'WAVEfmt ');
  view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,1,true);view.setUint32(24,16000,true);
  view.setUint32(28,32000,true);view.setUint16(32,2,true);view.setUint16(34,16,true);
  str(36,'data');view.setUint32(40,bytes.byteLength-44,true);
  samples.forEach((v,i)=>view.setInt16(44+2*i,Math.round(Math.max(-1,Math.min(1,v))*(v<0?32768:32767)),true));
  return bytes;
}
export function attachAssessment(container,card,t){
  if(!window.MediaRecorder || !navigator.mediaDevices || !window.AudioContext)return ()=>{};
  const box=document.createElement('section');container.append(box);
  box.innerHTML='<h3>'+t.audio+' · Microsoft Speech</h3><div class="row"><button type="button" data-record>'+t.record+'</button><button type="button" data-send disabled>'+t.send+' · Microsoft Speech</button></div><p role="status"></p>';
  const record=box.querySelector('[data-record]'),send=box.querySelector('[data-send]'),status=box.querySelector('[role=status]');
  let recorder,stream,timer,blob,closed=false;
  const release=()=>{clearTimeout(timer);stream?.getTracks().forEach(track=>track.stop());};
  const stop=()=>{if(recorder?.state==='recording')recorder.stop();};
  record.onclick=async()=>{
    if(recorder?.state==='recording'){stop();return;}
    record.disabled=true;send.disabled=true;blob=null;
    try{
      stream=await navigator.mediaDevices.getUserMedia({audio:true});
      if(closed){release();return;}
      recorder=new MediaRecorder(stream);const chunks=[];
      recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
      recorder.onstop=()=>{release();if(closed)return;blob=new Blob(chunks,{type:recorder.mimeType});record.textContent=t.record;send.disabled=!blob.size;};
      recorder.start();record.textContent=t.stop;timer=setTimeout(stop,14500);
    }catch{release();status.textContent=t.microphone;}finally{record.disabled=false;}
  };
  send.onclick=async()=>{
    send.disabled=record.disabled=true;status.textContent='…';
    try{
      const audio=await pcm(blob);
      const result=await fetch('/api/assessment?'+new URLSearchParams({lesson:card.lesson,index:card.index}),{method:'POST',headers:{'Content-Type':'audio/wav'},body:audio});
      if(!result.ok)throw Error(t.retry+' ('+result.status+')');
      const {scores,words}=await result.json();
      status.textContent=t.score+' · '+scores.score+'/100　'+words.map(w=>w.text+' '+w.score+'/100').join(' · ');
    }catch(e){status.textContent=e.message;}finally{record.disabled=false;send.disabled=false;}
  };
  function dispose(){closed=true;stop();release();window.removeEventListener('pagehide',dispose);box.remove();}
  window.addEventListener('pagehide',dispose);
  return dispose;
}
