// Removes keys whose value is undefined so they do not overwrite stored values.
export const omitUndefined = (source) =>
  Object.fromEntries(Object.entries(source).filter(([, value]) => value !== undefined));
