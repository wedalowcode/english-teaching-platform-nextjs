export class AttachmentError extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
    this.name = "AttachmentError";
  }
}

// 客户仍有关联附件时，禁止删除客户
export class CustomerHasAttachmentsError extends Error {
  constructor() {
    super("客户仍有附件，请先删除附件后再删除客户");
    this.name = "CustomerHasAttachmentsError";
  }
}