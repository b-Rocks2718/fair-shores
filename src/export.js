const XML = svg => new XMLSerializer().serializeToString(svg);
function download(blob,name) {
  const url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download=name;document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),10000);
}
// 2000 px on the long side: sharp when zoomed on a phone, small enough to text.
async function toPng(svg,longSide=2000) {
  const [,,w,h]=svg.getAttribute('viewBox').split(' ').map(Number),k=longSide/Math.max(w,h),width=Math.round(w*k),height=Math.round(h*k);
  svg.setAttribute('width',width);svg.setAttribute('height',height);
  const url=URL.createObjectURL(new Blob([XML(svg)],{type:'image/svg+xml'}));
  try {
    const image=new Image();image.src=url;await image.decode();
    const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
    canvas.getContext('2d').drawImage(image,0,0,width,height);
    return await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('No image')),'image/png'));
  } finally { URL.revokeObjectURL(url); }
}
export const saveSvg = (svg,name) => download(new Blob([XML(svg)],{type:'image/svg+xml'}),`${name}.svg`);
export const saveImage = async (svg,name) => download(await toPng(svg),`${name}.png`);
export function canShareImage() {
  try{return matchMedia('(pointer: coarse)').matches&&!!navigator.canShare?.({files:[new File([''],'map.png',{type:'image/png'})]});}catch{return false;}
}
export async function shareImage(svg,name,title) {
  await navigator.share({title,files:[new File([await toPng(svg)],`${name}.png`,{type:'image/png'})]});
}
