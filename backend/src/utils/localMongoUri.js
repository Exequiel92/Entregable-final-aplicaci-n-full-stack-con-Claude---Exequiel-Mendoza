const LOCAL_MONGO_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);

export function isLocalMongoUri(uri) {
  if (typeof uri !== 'string') return false;

  try {
    const parsedUri = new URL(uri);
    return ['mongodb:', 'mongodb+srv:'].includes(parsedUri.protocol)
      && LOCAL_MONGO_HOSTS.has(parsedUri.hostname.toLowerCase());
  } catch {
    return false;
  }
}
