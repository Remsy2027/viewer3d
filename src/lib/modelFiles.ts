const GLB_MAGIC = 0x46546c67;
const GLTF_VERSION = 2;

export const MAX_GLB_SIZE_BYTES = 200 * 1024 * 1024;
export const MAX_GLTF_SIZE_BYTES = 25 * 1024 * 1024;

export type ModelFileKind = 'glb' | 'gltf';

export interface ValidatedModelFile {
  kind: ModelFileKind;
}

function getExtension(fileName: string): string {
  const dotIndex = fileName.lastIndexOf('.');
  return dotIndex === -1 ? '' : fileName.slice(dotIndex).toLowerCase();
}

function formatLimit(bytes: number): string {
  return `${Math.round(bytes / (1024 * 1024))} MB`;
}

function isEmbeddedUri(uri: unknown): boolean {
  return typeof uri !== 'string' || uri.startsWith('data:');
}

async function validateGlb(file: File): Promise<ValidatedModelFile> {
  if (file.size > MAX_GLB_SIZE_BYTES) {
    throw new Error(`GLB files must be smaller than ${formatLimit(MAX_GLB_SIZE_BYTES)}.`);
  }

  if (file.size < 12) {
    throw new Error('This GLB file is empty or incomplete.');
  }

  const header = new DataView(await file.slice(0, 12).arrayBuffer());
  const magic = header.getUint32(0, true);
  const version = header.getUint32(4, true);
  const declaredLength = header.getUint32(8, true);

  if (magic !== GLB_MAGIC || version !== GLTF_VERSION) {
    throw new Error('This is not a valid glTF 2.0 binary file.');
  }

  if (declaredLength !== file.size) {
    throw new Error('This GLB file appears to be incomplete or damaged.');
  }

  return { kind: 'glb' };
}

async function validateGltf(file: File): Promise<ValidatedModelFile> {
  if (file.size > MAX_GLTF_SIZE_BYTES) {
    throw new Error(
      `JSON glTF files must be smaller than ${formatLimit(MAX_GLTF_SIZE_BYTES)}. Export large models as GLB instead.`,
    );
  }

  let document: unknown;

  try {
    document = JSON.parse(await file.text());
  } catch {
    throw new Error('This glTF file does not contain valid JSON.');
  }

  if (!document || typeof document !== 'object') {
    throw new Error('This is not a valid glTF 2.0 file.');
  }

  const gltf = document as {
    asset?: { version?: unknown };
    buffers?: Array<{ uri?: unknown }>;
    images?: Array<{ uri?: unknown }>;
  };

  if (typeof gltf.asset?.version !== 'string' || !gltf.asset.version.startsWith('2')) {
    throw new Error('Only glTF 2.0 models are supported.');
  }

  const hasExternalResources = [
    ...(gltf.buffers ?? []).map((buffer) => buffer.uri),
    ...(gltf.images ?? []).map((image) => image.uri),
  ].some((uri) => !isEmbeddedUri(uri));

  if (hasExternalResources) {
    throw new Error(
      'This glTF references separate textures or .bin files. Export it as a single GLB file and try again.',
    );
  }

  return { kind: 'gltf' };
}

export async function validateModelFile(file: File): Promise<ValidatedModelFile> {
  if (file.size === 0) {
    throw new Error('The selected file is empty.');
  }

  const extension = getExtension(file.name);

  if (extension === '.glb') {
    return validateGlb(file);
  }

  if (extension === '.gltf') {
    return validateGltf(file);
  }

  throw new Error('Choose a .glb or self-contained .gltf file.');
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
