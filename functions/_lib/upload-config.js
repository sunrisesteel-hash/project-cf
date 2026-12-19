// Google Drive: My Drive > Claudeflare > HSE > Project and Development > foto | dokumen  (salin ID tiap folder dari URL-nya)
const MB = 1024 * 1024;
export const UPLOAD_TARGETS = {
  foto: { folderId: 'ISI_ID_FOLDER_FOTO', prefix: 'HSEDEV', allowedMime: ['image/jpeg', 'image/png', 'image/webp'], maxBytes: MB },
  dokumen: { folderId: 'ISI_ID_FOLDER_DOKUMEN', prefix: 'HSEDOC', allowedMime: ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'], maxBytes: MB },
};
export const MAX_PHOTOS_PER_PROJECT = 3;
export const FILENAME_PATTERN = '{PREFIX}-{REF}-{DATE}-{TIME}-{RAND}';
