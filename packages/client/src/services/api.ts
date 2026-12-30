import { apiErrorSchema } from "@codecompass/shared";
import axios, { type AxiosError } from "axios";

export const api = axios.create({ baseURL: "/api/v1" });

api.interceptors.response.use(undefined, (error: AxiosError) => {
  const parsed = apiErrorSchema.safeParse(error.response?.data);
  const message = parsed.success
    ? parsed.data.error.message
    : "Cannot reach the server. Is it running?";
  return Promise.reject(new Error(message));
});
