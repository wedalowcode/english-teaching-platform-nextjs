import "server-only";

import { createWriteStream } from "node:fs";
import { mkdir, open, rm } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { Transform, type Readable } from "node:stream";
import { pipeline } from "node:stream/promises";

import { MAX_FILE_SIZE } from "./constants";
import { AttachmentError } from "./errors";

// 生产环境通过 UPLOAD_DIR 指定持久化目录
const root = resolve(
  process.env.UPLOAD_DIR ?? join(process.cwd(), "uploads"),
);

export const storage = {
  // 保存文件，并在写入过程中限制文件大小
  async save(key: string, source: Readable) {
    const path = join(root, key);

    await mkdir(dirname(path), { recursive: true });

    let size = 0;

    const limit = new Transform({
      transform(chunk, _encoding, callback) {
        size += chunk.length;

        callback(
          size > MAX_FILE_SIZE
            ? new AttachmentError("文件不能超过 10MB", 413)
            : null,
          chunk,
        );
      },
    });

    try {
      await pipeline(
        source,
        limit,
        createWriteStream(path, { flags: "wx" }),
      );
    } catch (error) {
      await rm(path, { force: true });
      throw error;
    }

    return size;
  },

  // 读取文件头
  async head(key: string, length: number) {
    const file = await open(join(root, key));

    try {
      const buffer = Buffer.alloc(length);

      await file.read(buffer, 0, length, 0);

      return buffer;
    } finally {
      await file.close();
    }
  },

  // 打开文件流
  async open(key: string) {
    const file = await open(join(root, key));

    return file.createReadStream();
  },

  // 删除物理文件
  async remove(key: string) {
    await rm(join(root, key), { force: true });
  },
};