export default interface CanStoreFile {
	put(filename: string, file: File, filePath?: string): Promise<void>;
	putStream(filename: string, stream: ReadableStream, filePath?: string): Promise<void>
	get(filename: string, filepath?: string): Promise<File | null>;
	delete(filename: string, filePath?: string): Promise<void>;
}
