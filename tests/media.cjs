const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
module.exports=async({api,wait})=>{
  const sample=fs.readFileSync(path.join(__dirname,'sample.mp4'));
  const srv=http.createServer((req,res)=>{
    const video=req.url==='/sample.mp4';
    res.setHeader('Content-Type',video?'video/mp4':'text/html');
    res.end(video?sample:'<!doctype html><title>ebb media test</title>');
  });
  await new Promise(resolve=>srv.listen(0,'127.0.0.1',resolve));
  try{
    await api.cmd('Page.navigate',{url:'http://127.0.0.1:'+srv.address().port+'/'});
    await wait(500);
    const result=await api.run(`(async()=>{
      const codec='video/mp4; codecs="avc1.42C00C, mp4a.40.2"';
      const data=await (await fetch('/sample.mp4')).arrayBuffer();
      const check=async(stream)=>{
        const video=document.createElement('video');
        video.muted=true;
        document.body.appendChild(video);
        let local;
        try{
          if(stream){
            const source=new MediaSource();
            const ready=new Promise(resolve=>source.addEventListener('sourceopen',resolve,{once:true}));
            video.src=local=URL.createObjectURL(source);
            await ready;
            const buf=source.addSourceBuffer(codec);
            const done=new Promise((resolve,reject)=>{
              buf.onupdateend=resolve;
              buf.onerror=()=>reject(Error('Segment error'));
            });
            buf.appendBuffer(data);
            await done;
            source.endOfStream();
          }else video.src='/sample.mp4';
          await video.play();
          await new Promise(resolve=>setTimeout(resolve,850));
          const q=video.getVideoPlaybackQuality();
          return {frames:q.totalVideoFrames-q.droppedVideoFrames, time:video.currentTime,
            width:video.videoWidth,audio:video.webkitAudioDecodedByteCount};
        }finally{
          video.pause();video.removeAttribute('src');video.load();video.remove();
          if(local)URL.revokeObjectURL(local);
        }
      };
      return {supports:MediaSource.isTypeSupported(codec),file:await check(false),stream:await check(true)};
    })()`);
    console.log('Decoded sample',result);
    assert.ok(result.supports);
    for(const m of [result.file,result.stream]){
      assert.equal(m.width,320);
      assert.ok(m.frames>=5 && m.time>.25);
      if(m.audio!==undefined)assert.ok(m.audio>0);
    }
    console.log('PASS H.264 and AAC playback from a file and Media Source Extensions');
  }finally{srv.close()}
};
