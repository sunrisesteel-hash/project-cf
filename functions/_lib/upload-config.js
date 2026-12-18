// Folder Drive: My Drive > Sunrise Steel > HSE > Development > foto  (salin ID dari URL folder tsb)
export const UPLOAD_TARGETS = {
  foto: { folderId: 'ISI_ID_FOLDER_FOTO', prefix: 'HSEDEV', allowedMime: ['image/jpeg', 'image/png', 'image/webp'], maxBytes: 5 * 1024 * 1024 },
};
export const FILENAME_PATTERN = '{PREFIX}-{REF}-{DATE}-{TIME}-{RAND}'; // contoh: HSEDEV-PRJ20261218K3F-20261218-093045-K3F9.jpg
