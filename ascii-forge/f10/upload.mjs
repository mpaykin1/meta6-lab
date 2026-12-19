// Three.js r160 host adapter. Call between host render/composer submissions.
// Only public renderer APIs own texture bindings/cache; no renderer.properties.
// Dirty 8^3 layout follows Atlas/Lithium, Sam Berkebile, Apache-2.0.
// Full source NOTICE/LICENSE: ../voxel/index.html. This module adds no draw/RAF.
export function createForgeUploader(THREE, renderer, volume) {
  if (String(THREE.REVISION) !== '160' || !renderer.capabilities?.isWebGL2 ||
      typeof renderer.copyTextureToTexture3D !== 'function' || typeof renderer.initTexture !== 'function') {
    throw Error('Forge uploader requires the pinned Three.js r160 WebGL2 host');
  }
  const gl = renderer.getContext();
  const check = () => {const error = gl.getError(); if (error !== gl.NO_ERROR) throw Error('Forge texture upload GL error ' + error);};
  const pixelNames = [gl.UNPACK_ALIGNMENT, gl.UNPACK_FLIP_Y_WEBGL, gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,
    gl.UNPACK_ROW_LENGTH, gl.UNPACK_IMAGE_HEIGHT, gl.UNPACK_SKIP_PIXELS, gl.UNPACK_SKIP_ROWS, gl.UNPACK_SKIP_IMAGES];
  const defaults = [1, false, false, 0, 0, 0, 0, 0], saved = new Array(pixelNames.length);
  let disposed = false, busy = false;
  // CPU-only source descriptors. copyTextureToTexture3D reads their typed arrays;
  // they never allocate GPU textures. Buffers are assigned from the reused packet.
  const copies = [['cells', 8, 'cellOrigin', 'cells'], ['bricks', 1, 'brickOrigin', 'brick'], ['coarse', 4, 'coarseOrigin', 'coarse']]
    .map(([key, extent, origin, bytes]) => ({key, origin, bytes,
      source: new THREE.Data3DTexture(null, extent, extent, extent),
      box: new THREE.Box3(new THREE.Vector3(), new THREE.Vector3(extent - 1, extent - 1, extent - 1)),
      position: new THREE.Vector3()}));
  function isolated(action) {
    if (disposed) throw Error('Forge uploader disposed');
    if (busy) throw Error('Forge uploader is not reentrant');
    if (gl.isContextLost()) throw Error('Forge host context lost');
    check();
    busy = true;
    const unpackBuffer = gl.getParameter(gl.PIXEL_UNPACK_BUFFER_BINDING);
    for (let i = 0; i < pixelNames.length; i++) saved[i] = gl.getParameter(pixelNames[i]);
    try {
      gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null);
      for (let i = 0; i < pixelNames.length; i++) gl.pixelStorei(pixelNames[i], defaults[i]);
      return action();
    } finally {
      for (let i = 0; i < pixelNames.length; i++) gl.pixelStorei(pixelNames[i], saved[i]);
      gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, unpackBuffer); busy = false;
    }
  }
  try {
    isolated(() => {for (const copy of copies) {renderer.initTexture(volume.textures[copy.key]); check();}});
  } catch (error) {
    for (const copy of copies) copy.source.dispose();
    throw error;
  }
  const write = packet => {
    for (const copy of copies) {
      copy.source.image.data = packet[copy.bytes];
      copy.position.fromArray(packet[copy.origin]);
      renderer.copyTextureToTexture3D(copy.box, copy.position, copy.source, volume.textures[copy.key]);
    }
    check(); // Throw before uploadDirty clears pending, so failed writes can retry.
  };
  const upload = () => volume.uploadDirty(write);
  return {
    flush() {return isolated(upload);},
    // The caller owns the volume; disposing one uploader never destroys it.
    dispose() {if (disposed) return; disposed = true; for (const copy of copies) copy.source.dispose();}
  };
}
