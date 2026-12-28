
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api";

function authenticatedHeaders(headers = {}) {
  const token = localStorage.getItem("nexora_token");
  return {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...headers,
  };
}

export async function apiRequest(endpoint, options = {}) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...authenticatedHeaders(options.headers),
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Something went wrong");
  }

  return data;
}

export async function apiDownload(endpoint, fallbackFileName) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    headers: authenticatedHeaders(),
  });

  if (!response.ok) {
    let message = "Unable to download report";
    try {
      const data = await response.json();
      message = data.message || message;
    } catch (error) {
      console.error("Report download returned a non-JSON error", error);
    }
    throw new Error(message);
  }

  const contentDisposition = response.headers.get("Content-Disposition") || "";
  const fileName = contentDisposition.match(/filename="([^"]+)"/i)?.[1] || fallbackFileName;
  return { blob: await response.blob(), fileName };
}
