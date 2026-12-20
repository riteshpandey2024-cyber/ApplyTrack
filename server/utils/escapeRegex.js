// Escapes regex metacharacters so user input is matched literally.
export const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
