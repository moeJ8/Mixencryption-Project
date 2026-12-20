/**
 * Max plaintext before encrypt. MongoDB documents are capped at 16 MiB; base64 ciphertext is ~4/3× size.
 */
export const MAX_VAULT_PLAINTEXT_BYTES = 12 * 1024 * 1024;

/** Max files per Workspace bulk encrypt run (each file still capped at MAX_VAULT_PLAINTEXT_BYTES). */
export const MAX_WORKSPACE_BULK_FILES = 24;

/** Base64 expansion for server field size guard (ciphertext is largest field). */
export const MAX_VAULT_BASE64_FIELD_CHARS = 17_000_000;

const IMAGE_MIMES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

const VIDEO_MIMES = ['video/mp4', 'video/webm', 'video/quicktime'];

const AUDIO_MIMES = [
  'audio/mpeg',
  'audio/wav',
  'audio/x-wav',
  'audio/ogg',
  'audio/webm',
  'audio/mp4',
  'audio/flac',
  'audio/aac',
  'audio/x-aac',
];

const DOCUMENT_MIMES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/rtf',
  'text/rtf',
];

/** Legacy vault rows only; not accepted in Workspace upload. */
const ARCHIVE_MIMES_LEGACY = [
  'application/zip',
  'application/x-zip-compressed',
  'application/x-7z-compressed',
  'application/vnd.rar-compressed',
  'application/x-rar-compressed',
  'application/gzip',
  'application/x-gzip',
  'application/x-tar',
];

const CODE_DATA_MIMES = [
  'text/plain',
  'text/csv',
  'text/markdown',
  'application/json',
  'application/xml',
  'text/xml',
  'application/yaml',
  'text/yaml',
  'text/x-yaml',
  'application/toml',
];

const ALLOWED_VAULT_MIMES = new Set([
  ...IMAGE_MIMES,
  ...VIDEO_MIMES,
  ...AUDIO_MIMES,
  ...DOCUMENT_MIMES,
  ...CODE_DATA_MIMES,
]);

const EXT_TO_MIME = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  mp4: 'video/mp4',
  webm: 'video/webm',
  mov: 'video/quicktime',
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  ogg: 'audio/ogg',
  m4a: 'audio/mp4',
  flac: 'audio/flac',
  aac: 'audio/aac',
  pdf: 'application/pdf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  rtf: 'application/rtf',
  csv: 'text/csv',
  json: 'application/json',
  xml: 'application/xml',
  md: 'text/markdown',
  markdown: 'text/markdown',
  txt: 'text/plain',
  log: 'text/plain',
  yaml: 'text/yaml',
  yml: 'text/yaml',
  toml: 'application/toml',
  html: 'text/plain',
  htm: 'text/plain',
  js: 'text/plain',
  mjs: 'text/plain',
  ts: 'text/plain',
  jsx: 'text/plain',
  tsx: 'text/plain',
  py: 'text/plain',
  java: 'text/plain',
  c: 'text/plain',
  cpp: 'text/plain',
  h: 'text/plain',
  cs: 'text/plain',
  go: 'text/plain',
  rs: 'text/plain',
  rb: 'text/plain',
  php: 'text/plain',
  sh: 'text/plain',
  sql: 'text/plain',
  env: 'text/plain',
};

const WORKSPACE_FILE_EXTENSIONS = [
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.gif',
  '.mp4',
  '.webm',
  '.mov',
  '.mp3',
  '.wav',
  '.ogg',
  '.m4a',
  '.flac',
  '.aac',
  '.pdf',
  '.doc',
  '.docx',
  '.xls',
  '.xlsx',
  '.ppt',
  '.pptx',
  '.rtf',
  '.csv',
  '.json',
  '.xml',
  '.md',
  '.markdown',
  '.txt',
  '.log',
  '.yaml',
  '.yml',
  '.toml',
  '.html',
  '.htm',
  '.js',
  '.mjs',
  '.ts',
  '.jsx',
  '.tsx',
  '.py',
  '.java',
  '.c',
  '.cpp',
  '.h',
  '.cs',
  '.go',
  '.rs',
  '.rb',
  '.php',
  '.sh',
  '.sql',
  '.env',
];

function joinAccept(mimes, extensions) {
  return [...mimes, ...extensions].join(',');
}

const IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];
const VIDEO_EXTENSIONS = ['.mp4', '.webm', '.mov'];
const AUDIO_EXTENSIONS = ['.mp3', '.wav', '.ogg', '.m4a', '.flac', '.aac'];
const DOCUMENT_EXTENSIONS = [
  '.pdf',
  '.doc',
  '.docx',
  '.xls',
  '.xlsx',
  '.ppt',
  '.pptx',
  '.rtf',
  '.csv',
];
const CODE_EXTENSIONS = [
  '.json',
  '.xml',
  '.md',
  '.markdown',
  '.txt',
  '.log',
  '.yaml',
  '.yml',
  '.toml',
  '.html',
  '.htm',
  '.js',
  '.mjs',
  '.ts',
  '.jsx',
  '.tsx',
  '.py',
  '.java',
  '.c',
  '.cpp',
  '.h',
  '.cs',
  '.go',
  '.rs',
  '.rb',
  '.php',
  '.sh',
  '.sql',
  '.env',
];

export const WORKSPACE_FILE_ACCEPT = joinAccept([...ALLOWED_VAULT_MIMES], WORKSPACE_FILE_EXTENSIONS);

export const WORKSPACE_INPUT_MODES = [
  { id: 'text', label: 'Text note', description: 'Type a message in the browser.' },
  { id: 'file', label: 'File upload', description: 'Encrypt documents, media, or code.' },
];

/** Optional picker filter; validation still uses the global allowlist. */
export const WORKSPACE_FILE_CATEGORIES = [
  {
    id: 'all',
    label: 'All types',
    accept: WORKSPACE_FILE_ACCEPT,
  },
  {
    id: 'documents',
    label: 'Documents',
    accept: joinAccept(DOCUMENT_MIMES, DOCUMENT_EXTENSIONS),
    extensions: DOCUMENT_EXTENSIONS,
    mimes: DOCUMENT_MIMES,
  },
  {
    id: 'media',
    label: 'Media',
    accept: joinAccept([...IMAGE_MIMES, ...VIDEO_MIMES, ...AUDIO_MIMES], [
      ...IMAGE_EXTENSIONS,
      ...VIDEO_EXTENSIONS,
      ...AUDIO_EXTENSIONS,
    ]),
    extensions: [...IMAGE_EXTENSIONS, ...VIDEO_EXTENSIONS, ...AUDIO_EXTENSIONS],
    mimes: [...IMAGE_MIMES, ...VIDEO_MIMES, ...AUDIO_MIMES],
  },
  {
    id: 'code',
    label: 'Code & data',
    accept: joinAccept(CODE_DATA_MIMES, CODE_EXTENSIONS),
    extensions: CODE_EXTENSIONS,
    mimes: CODE_DATA_MIMES,
  },
];

export const WORKSPACE_FORMAT_GROUPS = [
  {
    title: 'Documents',
    formats: ['PDF', 'Word (.doc, .docx)', 'Excel (.xls, .xlsx)', 'PowerPoint (.ppt, .pptx)', 'RTF', 'CSV'],
  },
  {
    title: 'Media',
    formats: [
      'Images: JPEG, PNG, WebP, GIF',
      'Video: MP4, WebM, MOV',
      'Audio: MP3, WAV, OGG, M4A, FLAC, AAC',
    ],
  },
  {
    title: 'Code & data',
    formats: [
      'JSON, XML, Markdown, YAML, TOML, CSV',
      'Source: .js, .ts, .py, .go, .rs, .java, .c, .cpp, .rb, .php, .sh, .sql, and more',
      'Plain text: .txt, .log, .env',
    ],
  },
];

export const WORKSPACE_FILE_HINT =
  'Use file upload for documents, media, and code. Max 12 MiB per file.';

export function fileMatchesWorkspaceCategory(file, categoryId) {
  if (!categoryId || categoryId === 'all') return true;
  const category = WORKSPACE_FILE_CATEGORIES.find((item) => item.id === categoryId);
  if (!category?.extensions) return true;
  const name = String(file?.name || '').toLowerCase();
  const ext = name.includes('.') ? `.${name.split('.').pop()}` : '';
  if (category.extensions.includes(ext)) return true;
  const mime = (file?.type || '').trim().toLowerCase();
  return Boolean(mime && category.mimes?.includes(mime));
}

export function isTextPlainMime(mime) {
  return mime === 'text/plain';
}

export function isAllowedVaultMime(mime) {
  if (!mime || typeof mime !== 'string') return false;
  const normalized = mime.trim().toLowerCase();
  return ALLOWED_VAULT_MIMES.has(normalized);
}

export function inferMimeFromFileName(fileName) {
  const base = String(fileName || '').split(/[/\\]/).pop() || '';
  const dot = base.lastIndexOf('.');
  if (dot < 0) return '';
  const ext = base.slice(dot + 1).toLowerCase();
  return EXT_TO_MIME[ext] || '';
}

function isDocumentMime(mime) {
  return DOCUMENT_MIMES.includes(mime);
}

function isArchiveMime(mime) {
  return ARCHIVE_MIMES_LEGACY.includes(mime);
}

function isCodeDataMime(mime) {
  if (isTextPlainMime(mime)) return false;
  if (CODE_DATA_MIMES.includes(mime)) return true;
  return mime.startsWith('text/') && mime !== 'text/html' && mime !== 'text/rtf';
}

export function vaultMediaKind(mime) {
  const m = (mime || '').toLowerCase();
  if (m.startsWith('image/')) return 'image';
  if (m.startsWith('video/')) return 'video';
  if (m.startsWith('audio/')) return 'audio';
  if (isDocumentMime(m)) return 'document';
  if (isArchiveMime(m)) return 'archive';
  if (isTextPlainMime(m)) return 'text';
  if (isCodeDataMime(m)) return 'code';
  return 'binary';
}

export function vaultTypeLabel(mime) {
  const kind = vaultMediaKind(mime);
  if (kind === 'image') return 'Image';
  if (kind === 'video') return 'Video';
  if (kind === 'audio') return 'Audio';
  if (kind === 'document') return 'Document';
  if (kind === 'archive') return 'Archive';
  if (kind === 'code') return 'Code';
  if (kind === 'text') return 'Text';
  return 'File';
}

/** Whether decrypted bytes can be shown in a UTF-8 textarea preview. */
export function vaultKindUsesTextPreview(kind) {
  return kind === 'text' || kind === 'code';
}