// message 可以直接展示给用户
export class AttachmentError extends Error {
  constructor(message: string, readonly status = 400) {
    super(message);
    this.name = "AttachmentError";
  }
}
