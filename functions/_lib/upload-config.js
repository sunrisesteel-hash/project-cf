// Folder Drive: My Drive > Sunrise Steel > HSE > Development > foto / dokumen (salin ID dari URL folder)
export const UPLOAD_TARGETS = {
  foto: { folderId: 'ISI_ID_FOLDER_FOTO', prefix: 'HSEDEV', allowedMime: ['image/jpeg', 'image/png', 'image/webp'], maxBytes: 5 * 1024 * 1024 },
  dokumen: { folderId: 'ISI_ID_FOLDER_DOKUMEN', prefix: 'HSEDOC', allowedMime: ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'], maxBytes: 8 * 1024 * 1024 },
};
export const FILENAME_PATTERN = '{PREFIX}-{REF}-{DATE}-{TIME}-{RAND}';
