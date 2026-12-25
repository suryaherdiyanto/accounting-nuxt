import CanStoreFile from "./contracts/storage.interface";

export default class StorageService {
	private driver: CanStoreFile;

	constructor(storage: CanStoreFile) {
		this.driver = storage;
	}

	public async put(filename: string, file: File, dir?: string): Promise<void> {
		await this.driver.put(filename, file, dir);
	}


	public async putStream(filename: string, stream: ReadableStream, dir: string): Promise<void> {
		await this.driver.putStream(filename, stream, dir)	
	}

	public async get(path: string): Promise<File | null> {
		return await this.driver.get(path);
	}

	public async delete(filename: string, dir?: string): Promise<void> {
		await this.driver.delete(filename, dir);
	}
}
