// QA storage layout for the implementation-advertised color readback tuple.
export function colorReadLayout(gl,format,type){
  const components=format===gl.RGBA?4:format===gl.RGB?3:0;
  const packed16=[gl.UNSIGNED_SHORT_4_4_4_4,gl.UNSIGNED_SHORT_5_5_5_1,gl.UNSIGNED_SHORT_5_6_5].includes(type);
  const packed32=type===gl.UNSIGNED_INT_2_10_10_10_REV;
  const ArrayType=type===gl.UNSIGNED_BYTE?Uint8Array:type===gl.FLOAT?Float32Array:
    [gl.HALF_FLOAT,gl.UNSIGNED_SHORT].includes(type)||packed16?Uint16Array:packed32?Uint32Array:null;
  if(!components||!ArrayType||(type===gl.UNSIGNED_SHORT_5_6_5?components!==3:(packed16||packed32)&&components!==4))
    throw Error('Unsupported original color readback '+format+'/'+type);
  return {ArrayType,wordsPerPixel:packed16||packed32?1:components};
}
