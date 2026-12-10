/** Private object storage for encrypted PDFs. */
export interface FileStorage {
  put(path: string, bytes: Uint8Array): Promise<void>;
  get(path: string): Promise<Uint8Array>;
  remove(path: string): Promise<void>;
}
