// Optional in-game feedback for choosing render quality and spotting hitches.
export class FrameMeter{
 constructor(){this.total=0;this.count=0;this.fps=0;this.frame=0;this.blastPeak=0;this.blastStart=Infinity;this.blastUntil=-Infinity;}
 beginBlast(now){if(now>this.blastUntil)this.blastPeak=0;this.blastStart=now;this.blastUntil=now+1000;}
 sample(now,elapsed,playing){
  if(!playing){this.total=this.count=0;return;}
  if(now>=this.blastStart&&now-elapsed<=this.blastUntil)this.blastPeak=Math.max(this.blastPeak,elapsed);
  this.total+=elapsed;this.count++;
  if(this.total>=500){this.frame=this.total/this.count;this.fps=Math.round(1000/this.frame);this.total=this.count=0;}
 }
 text(){return `${this.fps||'—'} FPS · ${this.frame.toFixed(1)} MS${this.blastPeak?' · BLAST '+Math.round(this.blastPeak)+' MS':''}`;}
}
