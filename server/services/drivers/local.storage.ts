import path from 'path';
import fs from 'fs';
import { Readable } from 'stream';
import { pipeline } from 'stream/promises';
import type { ReadableStream as NodeReadableStream } from 'stream/web';
import type CanStoreFile from '../contracts/storage.interface';

export default class LocalStorage implements CanStoreFile {
	private basePath: string;

	constructor(basePath: string = path.resolve(process.cwd(), 'storage/uploads')) {
		this.basePath = basePath;
	}

	public async put(filename: string, file: File, dir?: string): Promise<void> {
		const filePath = await this.prepare(filename, dir);
		const arrayBuffer = await file.arrayBuffer();
		const buffer = Buffer.from(arrayBuffer);
		await fs.promises.writeFile(filePath, buffer);
	}

	// Never overwrites, and leaves no partial file behind when the stream fails
	public async putStream(filename: string, stream: ReadableStream, dir?: string): Promise<void> {
		const filePath = await this.prepare(filename, dir);
		const handle = await fs.promises.open(filePath, 'wx');

		try {
			// `pipeline` only reads as fast as the disk can write
			await pipeline(Readable.fromWeb(stream as NodeReadableStream), handle.createWriteStream());
		} catch (error) {
			await fs.promises.rm(filePath, { force: true });
			throw error;
		}
	}

	public async get(filename: string, dir?: string): Promise<File | null> {
		const filePath = path.join(this.basePath, dir || '', filename);
		try {
			const data = await fs.promises.readFile(filePath);
			return new File([data], filename);
		} catch (error) {
			if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
				return null;
			}
			throw error;
		}
	}

	public async delete(filename: string, dir?: string): Promise<void> {
		await fs.promises.rm(path.join(this.basePath, dir || '', filename), { force: true });
	}

	private async prepare(filename: string, dir?: string): Promise<string> {
		const filePath = path.join(this.basePath, dir || '', filename);
		await fs.promises.mkdir(path.dirname(filePath), { recursive: true });
		return filePath;
	}
}
