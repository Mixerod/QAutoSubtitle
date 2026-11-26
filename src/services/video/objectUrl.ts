export function createVideoUrl(file: File): string {
  return URL.createObjectURL(file);
}

export function revokeVideoUrl(url: string | null): void {
  if (url !== null) {
    URL.revokeObjectURL(url);
  }
}
