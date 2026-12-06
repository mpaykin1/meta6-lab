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

function orientedBox(THREE, box, object) {
  return {
    center: box.getCenter(new THREE.Vector3()).applyMatrix4(object.matrix),
    extents: box.getSize(new THREE.Vector3()).multiply(object.scale).multiplyScalar(0.5).toArray(),
    axes: [
      new THREE.Vector3(1, 0, 0),
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(0, 0, 1)
    ].map(axis => axis.applyQuaternion(object.quaternion))
  };
}

function boxesOverlap(first, second) {
  const offset = second.center.clone().sub(first.center);
  const axis = first.center.clone();
  const radius = (box, direction) => box.axes.reduce(
    (sum, basis, index) => sum + box.extents[index] * Math.abs(basis.dot(direction)), 0
  );
  const separates = direction =>
    radius(first, direction) + radius(second, direction) - Math.abs(offset.dot(direction)) <= contactTolerance;

  // Test both sets of face normals and the axes perpendicular to pairs of edges.
  if (first.axes.some(separates) || second.axes.some(separates)) return false;
  for (const firstEdge of first.axes) {
    for (const secondEdge of second.axes) {
      axis.crossVectors(firstEdge, secondEdge);
      if (axis.lengthSq() > Number.EPSILON && separates(axis.normalize())) return false;
    }
  }
  return true;
}

// Factories return a fresh Object3D, local sockets, and optionally local
// solid boxes. Use several boxes around openings instead of boxing empty space.
export function assemble(THREE, recipe, catalog, { seed = 0, properties = [] } = {}) {
  const group = new THREE.Group();
  const parts = new Map();
  const releases = [];
  const animations = [];
  const solids = [];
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
    const errors = [];
    for (let index = releases.length - 1; index >= 0; index--) {
      try { releases[index](); } catch (error) { errors.push(error); }
    }
    releases.length = 0;
    animations.length = 0;
    solids.length = 0;
    parts.clear();
    if (errors.length) throw new AggregateError(errors, 'Forge part cleanup failed');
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
        const seatDepth = attach.seatDepth ?? 0;
        if (!Number.isFinite(seatDepth) || seatDepth < 0) throw new Error(`Invalid seat depth for ${id}`);
        target.position.addScaledVector(target.normal, -seatDepth);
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
      const boxes = solidBoxes.filter(box => !box.isEmpty()).map(box => orientedBox(THREE, box, object));
      for (const box of boxes) {
        for (const solid of solids) {
          if (boxesOverlap(box, solid.box)) {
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
    try { dispose(); } catch (cleanupError) {
      throw new AggregateError([error, cleanupError], 'Forge assembly and cleanup failed');
    }
    throw error;
  }
}
