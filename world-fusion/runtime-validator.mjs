export function validateRuntime(modules, required = []) {
  const errors = [];
  for (const name of required) {
    if (!Object.hasOwn(modules, name) || modules[name] == null) errors.push(`Missing module: ${name}`);
  }
  return { ok: errors.length === 0, errors };
}
