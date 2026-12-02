import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { Injectable, ServiceUnavailableException } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

export interface UploadedPdf {
  buffer: Buffer;
  originalname: string;
  mimetype: string;
  size: number;
}

export interface UploadedCommunityImage extends UploadedPdf {}

@Injectable()
export class MaterialStorageService {
  private requireBucket() {
    const bucket = process.env.MATERIALS_STORAGE_BUCKET?.trim();
    if (!bucket) {
      throw new ServiceUnavailableException("PDF storage is missing MATERIALS_STORAGE_BUCKET in the API environment. Add the exact bucket name to the API service and redeploy it.");
    }
    return bucket;
  }

  private createClient() {
    const endpoint = process.env.MATERIALS_STORAGE_ENDPOINT?.trim();
    const accessKeyId = process.env.MATERIALS_STORAGE_ACCESS_KEY_ID?.trim();
    const secretAccessKey = process.env.MATERIALS_STORAGE_SECRET_ACCESS_KEY?.trim();
    return new S3Client({
      region: process.env.MATERIALS_STORAGE_REGION?.trim() || "us-east-1",
      endpoint: endpoint || undefined,
      forcePathStyle: Boolean(endpoint),
      credentials: accessKeyId && secretAccessKey ? { accessKeyId, secretAccessKey } : undefined,
    });
  }

  async uploadPdf(file: UploadedPdf) {
    const bucket = this.requireBucket();
    const client = this.createClient();
    const key = `learning-materials/${randomUUID()}.pdf`;
    await client.send(new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: file.buffer,
      ContentLength: file.size,
      ContentType: "application/pdf",
      ContentDisposition: "inline",
      CacheControl: "private, no-store",
      ServerSideEncryption: process.env.MATERIALS_STORAGE_SSE === "true" ? "AES256" : undefined,
    }));
    return { key, originalName: file.originalname.replace(/[\\/\r\n\0]/g, "_").slice(0, 180) || "resource.pdf" };
  }

  async createReadUrl(key: string, originalName?: string | null) {
    return this.createMediaReadUrl(key, "application/pdf", originalName);
  }

  async uploadCommunityImage(file: UploadedCommunityImage, mimeType: string) {
    const bucket = this.requireBucket();
    const client = this.createClient();
    const extension = mimeType === "image/jpeg" ? "jpg" : mimeType === "image/png" ? "png" : "webp";
    const key = `community/${randomUUID()}.${extension}`;
    await client.send(new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: file.buffer,
      ContentLength: file.size,
      ContentType: mimeType,
      ContentDisposition: "inline",
      CacheControl: "private, no-store",
      ServerSideEncryption: process.env.MATERIALS_STORAGE_SSE === "true" ? "AES256" : undefined,
    }));
    return { key, mimeType };
  }

  async createMediaReadUrl(key: string, mimeType: string, originalName?: string | null) {
    const bucket = this.requireBucket();
    const client = this.createClient();
    const safeName = (originalName || "resource.pdf").replace(/["\r\n\\/]/g, "_").slice(0, 180);
    return getSignedUrl(client, new GetObjectCommand({
      Bucket: bucket,
      Key: key,
      ResponseContentType: mimeType,
      ResponseContentDisposition: originalName ? `inline; filename="${safeName}"` : "inline",
      ResponseCacheControl: "private, no-store",
    }), { expiresIn: 3600 });
  }

  async delete(key: string) {
    const bucket = this.requireBucket();
    const client = this.createClient();
    await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
  }
}
