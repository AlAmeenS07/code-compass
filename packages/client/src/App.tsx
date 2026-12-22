import { healthResponseSchema } from "@codecompass/shared";
import { useEffect, useState } from "react";

export function App() {
  const [status, setStatus] = useState("checking...");

  useEffect(() => {
    fetch("/api/health")
      .then((res) => res.json())
      .then((data: unknown) => setStatus(healthResponseSchema.parse(data).status))
      .catch(() => setStatus("unreachable"));
  }, []);

  return (
    <main>
      <h1>CodeCompass</h1>
      <p>Server: {status}</p>
    </main>
  );
}
