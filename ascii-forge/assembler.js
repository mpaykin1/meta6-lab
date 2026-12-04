const contactTolerance = 0.0001;

function partSeed(seed, id) {
  let hash = (2166136261 ^ seed) >>> 0;
  for (const character of id) {
    hash = Math.imul(hash ^ character.codePointAt(0), 16777619);
  }
  return hash >>> 0;
}

function readSocket(THREE, sockets, name, id) {
  const socket = Object.hasOwn(sockets, name) && sockets[name];
  const vectors = socket && [socket.position, socket.normal];
  if (!vectors || !vectors.every(v => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite))) {
    throw new Error(`Invalid socket ${id}.${name}`);
  }
  const position = new THREE.Vector3(...socket.position);
  const normal = new THREE.Vector3(...socket.normal);
  if (normal.lengthSq() < contactTolerance ** 2) {
    throw new Error(`Invalid normal for ${id}.${name}`);
  }
  return { position, normal: normal.normalize(), type: socket.type };
}

// Factories return a fresh Object3D, local sockets, and optionally local
// solid boxes. Use several boxes around openings instead of boxing empty space.
export function assemble(THREE, recipe, catalog, { seed = 0, properties = [] } = {}) {
  const group = new THREE.Group();
  const parts = new Map();
  const releases = [];
  const animations = [];
  const solids = [];
  const dimensions = new THREE.Vector3();
  let roots = 0;
  let disposed = false;

  function update(time) {
    if (disposed) return;
    for (const animate of animations) animate(time);
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    group.removeFromParent();
    group.clear();
    for (const release of releases.reverse()) release();
  }

  try {
    for (const step of recipe) {
      const { id, part, attach } = step;
      if (typeof id !== 'string' || !id || parts.has(id)) throw new Error(`Invalid recipe id: ${id}`);
      const factory = catalog.get(part);
      if (!factory) throw new Error(`Missing Forge part: ${part}`);
      const localSeed = partSeed(seed, id);
      const result = factory.create(THREE, {
        ...step.options,
        properties,
        seed: localSeed,
        variant: step.options?.variant ?? factory.variants?.[localSeed % factory.variants.length]
      });
      if (result.dispose) releases.push(() => result.dispose());
      if (result.update) animations.push(time => result.update(time));
      const { object, sockets, solidBoxes = [] } = result;
      if (!object?.isObject3D || object.parent || !sockets) throw new Error(`Invalid Forge part: ${part}`);
      if (!object.scale.toArray().every(value => Number.isFinite(value) && value > 0)) {
        throw new Error(`Invalid scale for ${id}`);
      }

      if (attach) {
        const parent = parts.get(attach.parent);
        if (!parent) throw new Error(`Unknown parent ${attach.parent} for ${id}`);
        if (parent.used.has(attach.to)) throw new Error(`Socket already occupied: ${attach.parent}.${attach.to}`);
        const target = readSocket(THREE, parent.sockets, attach.to, attach.parent);
        const source = readSocket(THREE, sockets, attach.from, id);
        if (target.type && source.type && target.type !== source.type) {
          throw new Error(`Incompatible sockets for ${id}: ${target.type} and ${source.type}`);
        }
        const normal = target.normal.divide(parent.object.scale)
          .applyQuaternion(parent.object.quaternion).normalize().negate();
        const position = target.position.applyMatrix4(parent.object.matrix);
        object.quaternion.setFromUnitVectors(source.normal.divide(object.scale).normalize(), normal);
        object.position.copy(position).sub(source.position.multiply(object.scale).applyQuaternion(object.quaternion));
        parent.used.add(attach.to);
      } else if (++roots !== 1) {
        throw new Error('A Forge recipe must have one root part');
      }

      object.updateMatrix();
      const boxes = solidBoxes.map(box => box.clone().applyMatrix4(object.matrix));
      for (const box of boxes) {
        for (const solid of solids) {
          box.clone().intersect(solid.box).getSize(dimensions);
          if (dimensions.x > contactTolerance && dimensions.y > contactTolerance && dimensions.z > contactTolerance) {
            throw new Error(`Parts overlap: ${id} and ${solid.id}`);
          }
        }
      }
      for (const box of boxes) solids.push({ id, box });
      group.add(object);
      parts.set(id, { object, sockets, used: new Set(attach ? [attach.from] : []) });
    }
    if (roots !== 1) throw new Error('A Forge recipe must have one root part');
    return { object: group, update, dispose };
  } catch (error) {
    dispose();
    throw error;
  }
}
