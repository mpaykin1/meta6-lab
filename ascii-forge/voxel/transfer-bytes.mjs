// QA only: logical bytes transferred by WebGL upload calls, not GPU timings.
// Count extents/format/type, not the capacity of a larger source TypedArray.
export function createTransferCounter(gl) {
  const components = new Map([[gl.RED,1],[gl.RED_INTEGER,1],[gl.ALPHA,1],[gl.LUMINANCE,1],
    [gl.DEPTH_COMPONENT,1],[gl.RG,2],[gl.RG_INTEGER,2],[gl.LUMINANCE_ALPHA,2],
    [gl.RGB,3],[gl.RGB_INTEGER,3],[gl.RGBA,4],[gl.RGBA_INTEGER,4]]);
  const types = new Map([[gl.BYTE,1],[gl.UNSIGNED_BYTE,1],[gl.SHORT,2],[gl.UNSIGNED_SHORT,2],
    [gl.HALF_FLOAT,2],[gl.INT,4],[gl.UNSIGNED_INT,4],[gl.FLOAT,4]]);
  const packed = new Map([[gl.UNSIGNED_SHORT_5_6_5,2],[gl.UNSIGNED_SHORT_4_4_4_4,2],
    [gl.UNSIGNED_SHORT_5_5_5_1,2],[gl.UNSIGNED_INT_2_10_10_10_REV,4],
    [gl.UNSIGNED_INT_10F_11F_11F_REV,4],[gl.UNSIGNED_INT_5_9_9_9_REV,4],
    [gl.UNSIGNED_INT_24_8,4],[gl.FLOAT_32_UNSIGNED_INT_24_8_REV,8]]);
  const valid = n => Number.isSafeInteger(n) && n >= 0;
  return (name, a) => {
    const result = {buffer:0,texture:0,allocation:0,unknown:0};
    if(name==='bufferData'||name==='bufferSubData') {
      const at=name==='bufferData'?1:2, data=a[at];
      if(name==='bufferData'&&typeof data==='number') {
        if(valid(data))result.allocation=data;else result.unknown=1;
      } else if(data===null) {
        if(name!=='bufferData')result.unknown=1;
      } else if(ArrayBuffer.isView(data)||data instanceof ArrayBuffer) {
        const element=data.BYTES_PER_ELEMENT||1,total=data.byteLength/element;
        const offset=a[3]??0,length=a[4]||total-offset;
        if(valid(offset)&&valid(length)&&offset+length<=total)result.buffer=length*element;
        else result.unknown=1;
      } else result.unknown=1;
      return result;
    }
    if(!['texImage2D','texSubImage2D','texImage3D','texSubImage3D'].includes(name)) {
      result.unknown=1;return result;
    }
    let width,height,depth=1,format,type,data;
    if(name==='texImage3D') [width,height,depth,format,type,data]=[a[3],a[4],a[5],a[7],a[8],a[9]];
    else if(name==='texSubImage3D') [width,height,depth,format,type,data]=[a[5],a[6],a[7],a[8],a[9],a[10]];
    else if(name==='texImage2D'&&a.length>=9) [width,height,format,type,data]=[a[3],a[4],a[6],a[7],a[8]];
    else if(name==='texSubImage2D'&&a.length>=9) [width,height,format,type,data]=[a[4],a[5],a[6],a[7],a[8]];
    else {
      const at=name==='texImage2D'?3:4;[format,type,data]=[a[at],a[at+1],a[at+2]];
      width=data?.videoWidth||data?.naturalWidth||data?.width;
      height=data?.videoHeight||data?.naturalHeight||data?.height;
    }
    const bytesPerPixel=packed.get(type)||(components.get(format)*types.get(type));
    if(![width,height,depth].every(valid)||!Number.isFinite(type)||!Number.isFinite(format)||!Number.isFinite(bytesPerPixel)) {result.unknown=1;return result;}
    const bytes=width*height*depth*bytesPerPixel;
    if(!valid(bytes))result.unknown=1;
    else if(data==null)result.allocation=bytes;
    else result.texture=bytes;
    return result;
  };
}
