import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

const EMPTY_DATA = () => ({ version: 1, guilds: {} });

export class JsonStore {
  constructor(filePath) {
    this.filePath = filePath;
    this.data = EMPTY_DATA();
    this.queue = Promise.resolve();
  }

  async init() {
    await mkdir(dirname(this.filePath), { recursive: true });
    try {
      this.data = JSON.parse(await readFile(this.filePath, 'utf8'));
      if (!this.data?.guilds || this.data.version !== 1) {
        throw new Error('The data file has an unsupported format.');
      }
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      await this.#save();
    }
  }

  async read(callback) {
    await this.queue;
    return callback(this.data);
  }

  async update(callback) {
    const task = this.queue.then(async () => {
      const result = callback(this.data);
      await this.#save();
      return result;
    });
    this.queue = task.catch(() => {});
    return task;
  }

  async #save() {
    const tempPath = `${this.filePath}.tmp`;
    await writeFile(tempPath, `${JSON.stringify(this.data, null, 2)}\n`, 'utf8');
    await rename(tempPath, this.filePath);
  }
}
