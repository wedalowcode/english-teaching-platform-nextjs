// 前后端共用，不要引入服务端模块

// 最大上传文件大小：10MB
export const MAX_FILE_SIZE = 10 * 1024 * 1024;

// 支持的文件类型
export const FILE_TYPES = {
  pdf: {
    mime: "application/pdf",
    magic: [0x25, 0x50, 0x44, 0x46],
  },
  png: {
    mime: "image/png",
    magic: [0x89, 0x50, 0x4e, 0x47],
  },
  jpg: {
    mime: "image/jpeg",
    magic: [0xff, 0xd8, 0xff],
  },
  jpeg: {
    mime: "image/jpeg",
    magic: [0xff, 0xd8, 0xff],
  },
  docx: {
    mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    magic: [0x50, 0x4b, 0x03, 0x04],
  },
  xlsx: {
    mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    magic: [0x50, 0x4b, 0x03, 0x04],
  },
} as const;

// 生成 input 的 accept 属性
export const ACCEPT = Object.keys(FILE_TYPES)
  .map((ext) => `.${ext}`)
  .join(",");