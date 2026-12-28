/** A value that can be watched. */
export class Store<T extends object> {
  private readonly watchers = new Set<(value: T) => void>();

  private value: T;

  constructor(value: T) {
    this.value = value;
  }

  get(): T {
    return this.value;
  }

  update(change: Partial<T>): void {
    this.value = { ...this.value, ...change };
    for (const watch of this.watchers) watch(this.value);
  }

  watch(run: (value: T) => void): () => void {
    this.watchers.add(run);
    return () => this.watchers.delete(run);
  }
}
