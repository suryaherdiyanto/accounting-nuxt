import path from 'path';
import fs from 'fs';
import CanStoreFile from '../contracts/storage.interface';

export default class LocalStorage implements CanStoreFile {
	private basePath: string;

	constructor() {
		this.basePath = path.join(__dirname, '..', 'storage/uploads');
	}

	public async put(filename: string, file: File, dir?: string): Promise<void> {
		const filePath = path.join(this.basePath, dir || '', filename);
		const arrayBuffer = await file.arrayBuffer();
		const buffer = Buffer.from(arrayBuffer);
		await fs.promises.writeFile(filePath, buffer);
	}

	public async putStream(filename: string, stream: ReadableStream, dir?: string): Promise<void> {
		const filePath = path.join(this.basePath, dir || '', filename);
		const writableStream = fs.createWriteStream(filePath);
		const reader = stream.getReader();

		const pump = async () => {
			const { done, value } = await reader.read();
			if (done) {
				writableStream.end();
				return;
			}

			writableStream.write(value)
		}

		await pump();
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
}
