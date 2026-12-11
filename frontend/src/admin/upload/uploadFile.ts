const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:5000/api/v1";

export async function uploadFile(file: File): Promise<string> {
  const body = new FormData();
  body.append("media", file);

  const response = await fetch(`${API_URL}/admin/media/upload`, {
    method: "POST",
    credentials: "include", // sends your login cookie
    body,
  });

  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(result.message ?? `Upload failed (${response.status})`);
  }
  return result.media.url;
}
