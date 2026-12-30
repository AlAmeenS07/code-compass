import { apiErrorSchema } from "@codecompass/shared";
import axios, { type AxiosError } from "axios";

export const api = axios.create({ baseURL: "/api/v1" });

api.interceptors.response.use(undefined, async (error: AxiosError) => {
  const body = await readBody(error.response?.data);
  const parsed = apiErrorSchema.safeParse(body);
  const message = parsed.success
    ? parsed.data.error.message
    : "Cannot reach the server. Is it running?";
  throw new Error(message);
});

// A failed stream request gives its error body as a stream, not as JSON.
async function readBody(data: unknown): Promise<unknown> {
  if (!(data instanceof ReadableStream)) return data;
  return new Response(data).json().catch(() => null);
}
