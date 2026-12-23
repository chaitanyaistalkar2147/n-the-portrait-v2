(() => {
  const canvas = document.getElementById('portrait');
  const ctx = canvas.getContext('2d');
  const button = document.getElementById('start');
  const status = document.getElementById('status');
  const image = new Image();
  image.src = './reference.jpg';
  let points = [], particles = [], running = false, raf = 0;
  let W = 0, H = 0, dpr = 1;

  function resize(){
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W*dpr); canvas.height = Math.round(H*dpr);
    canvas.style.width = W+'px'; canvas.style.height = H+'px';
    ctx.setTransform(dpr,0,0,dpr,0,0);
    if(image.complete && image.naturalWidth) buildPoints();
    if(!running) drawIdle();
  }

  function buildPoints(){
    const maxW = Math.min(W*0.88, 560);
    const maxH = H*0.72;
    const scale = Math.min(maxW/image.naturalWidth, maxH/image.naturalHeight);
    const drawW = image.naturalWidth*scale;
    const drawH = image.naturalHeight*scale;
    const left = (W-drawW)/2;
    const top = (H-drawH)/2 - H*0.015;
    // Sample the original photograph. Each selected dark pixel becomes one N.
    const cols = Math.max(48, Math.min(104, Math.floor(drawW/5.1)));
    const cellW = drawW/cols;
    const cellH = cellW*1.72; // compensate for tall monospace glyphs
    const rows = Math.max(1, Math.floor(drawH/cellH));
    const off = document.createElement('canvas'); off.width=cols; off.height=rows;
    const octx=off.getContext('2d',{willReadFrequently:true});
    octx.fillStyle='#fff'; octx.fillRect(0,0,cols,rows);
    octx.drawImage(image,0,0,cols,rows);
    const data=octx.getImageData(0,0,cols,rows).data;
    points=[];
    const actualW=cols*cellW, actualH=rows*cellH;
    const x0=(W-actualW)/2, y0=(H-actualH)/2-H*0.015;
    for(let y=0;y<rows;y++) for(let x=0;x<cols;x++){
      const i=(y*cols+x)*4;
      const lum=(data[i]*.299+data[i+1]*.587+data[i+2]*.114);
      // Keep midtones as well as shadows; dark pixels have denser letter coverage.
      const darkness=255-lum;
      const threshold=82 + Math.random()*38;
      if(darkness>threshold){
        const probability=Math.min(1,(darkness-threshold+55)/120);
        if(Math.random()<probability){
          points.push({x:x0+x*cellW,y:y0+y*cellH,alpha:Math.min(1,.45+darkness/420)});
        }
      }
    }
    // Ensure enough detail while retaining a natural image silhouette.
    points=points.map(p=>({...p, sx:Math.random()*W, sy:-Math.random()*H-H*.1, delay:Math.random()*1500, landed:false}));
  }

  function drawIdle(){
    ctx.clearRect(0,0,W,H);
    ctx.fillStyle='#050505';ctx.fillRect(0,0,W,H);
  }

  function start(){
    if(!image.complete || !image.naturalWidth){status.textContent='Portrait image is still loading';return;}
    cancelAnimationFrame(raf); buildPoints(); running=true; button.disabled=true; button.textContent='CREATING'; status.textContent='';
    const startTime=performance.now();
    const duration=4800;
    function frame(now){
      ctx.fillStyle='rgba(5,5,5,0.34)';ctx.fillRect(0,0,W,H);
      const elapsed=now-startTime;
      const progress=Math.min(1,elapsed/duration);
      ctx.font=`bold ${Math.max(7,Math.min(11,W/72))}px monospace`;
      ctx.textAlign='center';ctx.textBaseline='middle';
      for(const p of points){
        const local=Math.max(0,Math.min(1,(elapsed-p.delay)/(duration-p.delay)));
        const ease=1-Math.pow(1-local,2.4);
        const x=p.sx+(p.x-p.sx)*ease;
        const y=p.sy+(p.y-p.sy)*ease;
        ctx.globalAlpha=local===0?0:p.alpha;
        ctx.fillStyle='#f4f4f4';ctx.fillText('N',x,y);
      }
      ctx.globalAlpha=1;
      if(progress<1){raf=requestAnimationFrame(frame);}else{
        // Crisp final portrait, without trails or motion blur.
        ctx.fillStyle='#050505';ctx.fillRect(0,0,W,H);
        ctx.font=`bold ${Math.max(7,Math.min(11,W/72))}px monospace`;
        ctx.textAlign='center';ctx.textBaseline='middle';
        for(const p of points){ctx.globalAlpha=p.alpha;ctx.fillStyle='#f4f4f4';ctx.fillText('N',p.x,p.y);}
        ctx.globalAlpha=1;button.disabled=false;button.textContent='REPLAY';running=false;
      }
    }
    drawIdle();raf=requestAnimationFrame(frame);
  }

  image.onload=()=>{buildPoints();status.textContent='';button.disabled=false;};
  image.onerror=()=>{button.disabled=true;status.textContent='Could not load reference.jpg';};
  button.addEventListener('click',start);
  window.addEventListener('resize',resize);
  button.disabled=true;status.textContent='Preparing portrait…';resize();
})();
