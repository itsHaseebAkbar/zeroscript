import {readEmbeddedImageFile,inspectEmbeddedImage} from './embedded-media-slot.js';
import {readableText} from './brand-palette.js';
export const LOGO_SAMPLE_LIMITS=Object.freeze({bytes:1400000,edge:4096,pixels:4194304,sampleEdge:128,alpha:192,candidates:5});
const hex=n=>'#'+n.toString(16).padStart(6,'0');
const far=(a,b)=>Math.hypot((a>>16)-(b>>16),((a>>8)&255)-((b>>8)&255),(a&255)-(b&255))>=18;
export function dominantLogoColors(pixels){
 if(!(pixels instanceof Uint8ClampedArray||pixels instanceof Uint8Array)||!pixels.length||pixels.length%4!==0||pixels.length>LOGO_SAMPLE_LIMITS.sampleEdge**2*4)throw Error('Invalid bounded logo pixel sample.');
 const buckets=new Map();let eligible=0;
 for(let i=0;i<pixels.length;i+=4){const r=pixels[i],g=pixels[i+1],b=pixels[i+2],a=pixels[i+3];if(a<LOGO_SAMPLE_LIMITS.alpha)continue;eligible++;const bin=((r>>3)<<10)|((g>>3)<<5)|(b>>3),rgb=(r<<16)|(g<<8)|b;let group=buckets.get(bin);if(!group){group={count:0,colors:new Map(),bin};buckets.set(bin,group);}group.count++;group.colors.set(rgb,(group.colors.get(rgb)||0)+1);}
 if(!eligible)throw Error('No sufficiently opaque logo pixels found. Transparent and low-alpha padding is ignored.');
 const candidates=[];for(const bucket of [...buckets.values()].sort((a,b)=>b.count-a.count||a.bin-b.bin)){const [rgb]=[...bucket.colors.entries()].sort((a,b)=>b[1]-a[1]||a[0]-b[0])[0];if(candidates.some(x=>!far(x.rgb,rgb)))continue;const color=hex(rgb);candidates.push({rgb,hex:color,share:bucket.count/eligible,contrast:readableText(color)});if(candidates.length>=LOGO_SAMPLE_LIMITS.candidates)break;}
 return {eligiblePixels:eligible,sampledPixels:pixels.length/4,candidates:candidates.map(({rgb,...v})=>v)};
}
function assertStaticPng(bytes){
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);let at=8,n=0,ended=false;while(at+12<=bytes.length){if(++n>4096)throw Error('PNG has too many chunks.');const length=view.getUint32(at),end=at+12+length;if(end>bytes.length)throw Error('Malformed PNG chunk.');const type=String.fromCharCode(...bytes.subarray(at+4,at+8));if(type==='acTL')throw Error('Animated PNG logos are not supported. Choose a static PNG or JPEG.');if(type==='IEND'){ended=true;break;}at=end;}if(!ended)throw Error('PNG is missing its end marker.');
}
export async function decodeLogoPixels(data,{document:doc=globalThis.document}={}){
 if(!doc?.createElement)throw Error('Browser canvas decoder unavailable.');const img=doc.createElement('img'),canvas=doc.createElement('canvas');try{img.src=data;await img.decode();const width=img.naturalWidth,height=img.naturalHeight;if(!width||!height||width>LOGO_SAMPLE_LIMITS.edge||height>LOGO_SAMPLE_LIMITS.edge||width*height>LOGO_SAMPLE_LIMITS.pixels)throw Error('Logo exceeds 4096px edge or 4 megapixel decoding limit.');const scale=Math.min(1,LOGO_SAMPLE_LIMITS.sampleEdge/Math.max(width,height));canvas.width=Math.max(1,Math.round(width*scale));canvas.height=Math.max(1,Math.round(height*scale));const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)throw Error('Browser pixel sampler unavailable.');ctx.imageSmoothingEnabled=false;ctx.drawImage(img,0,0,canvas.width,canvas.height);const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;return {width,height,pixels};}finally{img.removeAttribute('src');canvas.width=canvas.height=0;}
}
export async function sampleLogoFile(file,{decode=decodeLogoPixels}={}){
 if(!file||!Number.isInteger(file.size)||file.size<1||file.size>LOGO_SAMPLE_LIMITS.bytes||!(/\.(png|jpe?g)$/i.test(file.name||'')))throw Error('Choose a local static PNG or JPEG logo under 1.4 MB. SVG and remote images are not accepted.');
 let result=null;await readEmbeddedImageFile(file,{decode:async data=>{const meta=inspectEmbeddedImage(data);if(!['image/png','image/jpeg'].includes(meta.mime)||meta.width>LOGO_SAMPLE_LIMITS.edge||meta.height>LOGO_SAMPLE_LIMITS.edge||meta.width*meta.height>LOGO_SAMPLE_LIMITS.pixels)throw Error('Logo exceeds the 4096px edge / 4 megapixel limit.');if(meta.mime==='image/png')assertStaticPng(meta.bytes);const decoded=await decode(data);result={width:decoded.width,height:decoded.height,...dominantLogoColors(decoded.pixels)};return {width:decoded.width,height:decoded.height};}});
 if(!result)throw Error('Logo could not be decoded.');return result;
}
