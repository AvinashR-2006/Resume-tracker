const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3001/api";

export function getToken() {
  return localStorage.getItem("resumerun-token") || "";
}

export function setToken(token) {
  localStorage.setItem("resumerun-token", token);
}

export async function api(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
      ...(options.headers || {})
    }
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload.error || "Request failed");
  }

  const contentType = response.headers.get("Content-Type") || "";
  if (contentType.includes("application/json")) {
    return response.json();
  }
  return response.text();
}

export async function uploadResume(file) {
  const formData = new FormData();
  formData.append("resume", file);
  const response = await fetch(`${API_BASE}/resume/upload`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${getToken()}`
    },
    body: formData
  });
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload.error || "Upload failed");
  }
  return response.json();
}

export async function streamChat(messages, onChunk) {
  const response = await fetch(`${API_BASE}/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${getToken()}`
    },
    body: JSON.stringify({ messages })
  });

  if (!response.ok || !response.body) {
    throw new Error("Chat failed");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let result = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    const text = decoder.decode(value);
    result += text;
    onChunk(result);
  }
  return result;
}
