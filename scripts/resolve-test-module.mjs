const knownExtensions = [".ts", ".tsx", ".mts", ".cts", ".js", ".mjs", ".cjs", ".jsx", ".json"];

export function resolveTestModule(specifier, context, next) {
  if (specifier.startsWith("@/")) {
    const aliasPath = specifier.slice(2);
    const hasExtension = knownExtensions.some(extension => aliasPath.endsWith(extension));
    const resolved = new URL("../src/" + aliasPath + (hasExtension ? "" : ".ts"), import.meta.url);
    return next(resolved.href, context);
  }

  if (specifier.startsWith(".") && context.parentURL && !knownExtensions.some(extension => specifier.endsWith(extension))) {
    const parentPath = new URL(context.parentURL).pathname;
    if (/\.(?:ts|tsx|mts|cts)$/.test(parentPath)) {
      return next(specifier + ".ts", context);
    }
  }

  return next(specifier, context);
}
