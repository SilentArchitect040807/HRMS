'use strict';
// Code 128 symbol widths (ISO/IEC 15417), plus a decoder for numeric Code Set C.
const AttendanceBarcode = (() => {
  const patterns = ('212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112').split(' ').map(x=>Array.from(x,Number));
  const TEST_CODE='94928374650123';
  const isTest=value=>String(value)===TEST_CODE;
  const isCode=value=>isTest(value)||/^93\d{10}[0-2][0-4]$/.test(String(value));
  const modes=['On-site','Remote','Hybrid'], events=['Check-in','Half-day checkout','Full-day checkout','Short-leave checkout','Attendance'];
  function encode(value) {
    if (!/^(?:\d{2})+$/.test(value)) throw Error('Code 128 C requires digit pairs');
    const data=value.match(/\d{2}/g).map(Number);
    const sum=(105+data.reduce((s,v,i)=>s+v*(i+1),0))%103;
    return [105,...data,sum,106].flatMap(n=>patterns[n]);
  }
  function create(mode,event,at=Date.now()) {
    return '93'+String(Math.floor(at/1000)).padStart(10,'0')+modes.indexOf(mode)+events.indexOf(event);
  }
  function validate(value,now=Date.now()) {
    if (!/^93\d{10}[0-2][0-4]$/.test(String(value))) return {error:'Not a Spicart attendance barcode. Scan the current barcode displayed on your laptop.'};
    const issued=Number(value.slice(2,12))*1000, age=now-issued;
    if(age>=60000) return {error:'This barcode has expired. Scan the freshly displayed code.'};
    if(age < -5000) return {error:'The barcode time is ahead of this device. Check the clocks on both devices.'};
    return {value,mode:modes[Number(value[12])],event:events[Number(value[13])],issued,expires:issued+60000};
  }
  function svg(value) {
    const widths=encode(value), total=widths.reduce((a,b)=>a+b,0)+28; let x=14;
    const rects=widths.map((w,i)=>{let r=i%2===0?'<rect x="'+x+'" y="2" width="'+w+'" height="39"/>':'';x+=w;return r}).join('');
    return '<svg class="barcode-image" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+total+' 46" role="img" aria-label="Scannable Code 128 attendance barcode" shape-rendering="crispEdges"><rect width="'+total+'" height="46" fill="#fff"/><g fill="#000">'+rects+'</g></svg>';
  }
  // Compare each group of six alternating black/white runs with legal symbols.
  // Matching is normalized to the group's module width, compensating for distance.
  function match(runs,offset,expected,maxError=.40) {
    const count=expected===106?7:6;
    if(offset+count>runs.length)return null;
    const observed=runs.slice(offset,offset+count), sum=observed.reduce((a,b)=>a+b,0);
    const scale=sum/(expected===106?13:11);
    if(scale<.70)return null;
    let best=-1,error=Infinity;
    const choices=expected==null?Array.from({length:100},(_,i)=>i):[expected];
    for(const candidate of choices){
      let total=0,max=0;const pattern=patterns[candidate];
      for(let i=0;i<count;i++){let delta=Math.abs(observed[i]/scale-pattern[i]); total+=delta;max=Math.max(max,delta)}
      const score=total/count;
      if(max<1.20&&score<error){error=score;best=candidate;}
    }
    return error<=maxError?{code:best,scale,error}:null;
  }
  const quantile=(counts,n,p)=>{let sum=0;for(let i=0;i<256;i++){sum+=counts[i];if(sum>=n*p)return i;}return 255;};
  function decodeRuns(runs) {
    for(const reverse of [false,true]){
      const ordered=reverse?runs.slice().reverse():runs, widths=ordered.map(r=>r.n);
      for(let j=0;j+60<ordered.length;j++){
        if(!ordered[j].black)continue;
        // A complete symbol starts after a white quiet zone; don't require a screen-sized margin.
        const start=match(widths,j,105,.42);if(!start)continue;
        if(j>0&&widths[j-1]<start.scale*2.5)continue;
        let offset=j+6, data=[],ok=true,scale=start.scale;
        for(let k=0;k<7;k++){
          let m;
          if(k===0){
            const c93=match(widths,offset,93,.44),c94=match(widths,offset,94,.44);
            m=c93&&c94?(c93.error<=c94.error?c93:c94):c93||c94;
          }else m=match(widths,offset,null,.44);
          if(!m||m.scale/scale<.63||m.scale/scale>1.58){ok=false;break}
          data.push(m.code);offset+=6;scale=.6*scale+.4*m.scale;
        }
        if(!ok)continue;
        // The known payload determines the required Code 128 checksum. Never accept an unverified match.
        const checksum=(105+data.reduce((sum,v,i)=>sum+v*(i+1),0))%103;
        const check=match(widths,offset,checksum,.46);if(!check||check.scale/scale<.6||check.scale/scale>1.65)continue;
        const stop=match(widths,offset+6,106,.45);if(!stop||stop.scale/scale<.6||stop.scale/scale>1.65)continue;
        const result=data.map(n=>String(n).padStart(2,'0')).join('');
        if(isCode(result))return result;
      }
    }
    return null;
  }
  function decodeLine(values) {
    if(values.length<75)return null;
    let min=255,max=0;const counts=new Uint32Array(256);
    for(const v of values){const k=Math.max(0,Math.min(255,Math.round(v)));counts[k]++;min=Math.min(min,k);max=Math.max(max,k);}
    if(max-min<28)return null;
    const lo=quantile(counts,values.length,.06),hi=quantile(counts,values.length,.94);
    const thresholds=[(min+max)/2,(lo+hi)/2,min+(max-min)*.36,min+(max-min)*.64,lo+(hi-lo)*.38,lo+(hi-lo)*.62].filter((x,i,a)=>Number.isFinite(x)&&a.findIndex(y=>Math.abs(x-y)<4)===i);
    for(const threshold of thresholds){
      let runs=[],black=values[0]<threshold,len=1;
      for(let i=1;i<values.length;i++){let b=values[i]<threshold;if(b===black)len++;else{runs.push({black,n:len});black=b;len=1;}}
      runs.push({black,n:len});
      const hit=decodeRuns(runs);if(hit)return hit;
    }
    // Mild local thresholding helps when the brightness of a laptop display varies across the image.
    const rad=Math.max(12,Math.round(values.length/18)),pad=values.length;
    const sums=new Float64Array(pad+1);for(let i=0;i<pad;i++)sums[i+1]=sums[i]+values[i];
    let runs=[],black=false,len=0;
    for(let i=0;i<pad;i++){
      const a=Math.max(0,i-rad),b=Math.min(pad,i+rad+1),avg=(sums[b]-sums[a])/(b-a);
      const next=values[i]<avg-5;
      if(i===0||next===black){black=next;len++;}else{runs.push({black,n:len});black=next;len=1;}
    }
    if(len)runs.push({black,n:len});
    return decodeRuns(runs);
  }
  function decodeImage(imageData,pass=0) {
    const {data,width:w,height:h}=imageData;
    if(w<80||h<12)return null;
    // The live frame is processed at camera resolution. Average three perpendicular samples
    // to reduce display moiré/noise and try both orientations when a phone is rotated.
    const luma=(x,y)=>{let p=(y*w+x)*4;return data[p]*.299+data[p+1]*.587+data[p+2]*.114;};
    const scan=(vertical,center,slope,average)=>{
      const length=vertical?h:w,cross=vertical?w:h;
      const vals=new Float32Array(length);let n=0;
      for(let x=0;x<length;x++){
        const y=Math.round(cross*center+(x-length/2)*slope);if(y<0||y>=cross)continue;
        const c=vertical?luma(y,x):luma(x,y);
        if(average&&y>0&&y<cross-1)vals[n++]=(c*2+(vertical?luma(y-1,x)+luma(y+1,x):luma(x,y-1)+luma(x,y+1)))/4;
        else vals[n++]=c;
      }
      return decodeLine(vals.subarray(0,n));
    };
    const centers=[.5,.43,.57,.36,.64,.28,.72,.2,.8,.12,.88];
    // Prioritize the center of the scan guide and horizontal/vertical bars.
    for(const center of centers.slice(0,7))for(const vertical of [false,true]){
      const hit=scan(vertical,center,0,true);if(hit)return hit;
    }
    const slopes=pass%2?[.12,-.12,.25,-.25,.35,-.35]:[.06,-.06,.18,-.18,.30,-.30];
    for(const slope of slopes)for(const center of centers.slice(0,7))for(const vertical of [false,true]){
      const hit=scan(vertical,center,slope,true);if(hit)return hit;
    }
    for(const center of centers)for(const vertical of [false,true]){
      const hit=scan(vertical,center,0,false);if(hit)return hit;
    }
    return null;
  }
  return {encode,create,validate,svg,decodeLine,decodeImage,TEST_CODE,isTest,isCode};
})();

export { AttendanceBarcode };
