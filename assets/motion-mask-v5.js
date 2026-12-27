/* Remaining safe single-leaf transform/mask source variants. */
const n=v=>String(Math.round(v*1000)/1000),a=i=>Math.max(.1,Math.min(2,typeof i==='number'&&Number.isFinite(i)?i/100:1)),deg=v=>n(v)+'deg',pc=v=>n(v)+'%';
const k=rows=>rows.map(([t,o])=>t+'%{'+Object.entries(o).map(([p,v])=>p+':'+v).join(';')+'}').join('');
const s=(ref,label,make,description,opts={})=>Object.freeze({id:'m'+String(ref).padStart(3,'0'),sourceRef:'M'+String(ref).padStart(3,'0'),label,description,category:'entrance',trigger:'load',mode:'animation',duration:750,delay:0,iterations:1,repeatable:false,easing:'ease-out',minDuration:300,make,...opts});
function stairs(progress,intensity){const points=['0 100%'],delay=.07*a(intensity),span=1-delay*5;for(let j=0;j<6;j++){const f=Math.max(0,Math.min(1,(progress-j*delay)/span)),y=100-100*f;points.push(pc(j*100/6)+' '+pc(y),pc((j+1)*100/6)+' '+pc(y))}points.push('100% 100%');return 'polygon('+points.join(',')+')'}
export const MASK_MOTION_SPECS=Object.freeze([
 s(35,'Classic bounce-in',i=>k([[0,{scale:n(1-.45*a(i)),opacity:'0'}],[35,{scale:n(1+.18*a(i)),opacity:'1'}],[55,{scale:n(1-.09*a(i))}],[72,{scale:n(1+.045*a(i))}],[86,{scale:n(1-.02*a(i))}],[100,{scale:'1'}]]),'Classic multi-rebound scale entrance.',{duration:920,easing:'soft-spring'}),
 s(58,'Pure rotate in',i=>k([[0,{rotate:deg(-80*a(i)),opacity:'0'}],[100,{rotate:'0deg',opacity:'1'}]]),'Pure in-plane rotation plus fade; no scale.'),
 s(75,'Two-axis shear entrance',i=>k([[0,{transform:'skew('+deg(-26*a(i))+','+deg(12*a(i))+')',opacity:'0'}],[63,{transform:'skew('+deg(4*a(i))+','+deg(-3*a(i))+')',opacity:'1'}],[100,{transform:'skew(0deg,0deg)',opacity:'1'}]]),'X/Y shear straightens with damped settling.'),
 s(87,'Arch window reveal',i=>k([[0,{'clip-path':'inset('+pc(Math.min(45,18*a(i)))+' '+pc(Math.min(45,24*a(i)))+' 0 round 60% 60% 0 0 / 65% 65% 0 0)'}],[100,{'clip-path':'inset(0 0 0 round 0% 0% 0 0 / 0% 0% 0 0)'}]]),'Rounded arch silhouette expands to rectangular frame.'),
 s(93,'Rounded pill expansion',i=>k([[0,{'clip-path':'inset(0 '+pc(Math.min(49,40*a(i)))+' round 999px)'}],[100,{'clip-path':'inset(0 0 round 0px)'}]]),'Tight centered pill widens to full rectangular frame.'),
 s(96,'Staircase step wipe',i=>k([0,10,20,30,40,50,60,70,80,90,100].map(t=>[t,{'clip-path':stairs(t/100,i)}])),'Six actual independently timed vertical reveal bands, one continuous polygon.',{duration:1100,easing:'linear'})
]);
