export function go(path: string): void {
  location.hash = `#/${path}`;
}
