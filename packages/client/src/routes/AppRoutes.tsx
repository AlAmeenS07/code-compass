import { Route, Routes } from "react-router";
import { AppLayout } from "../layouts/AppLayout";
import { ChatPage } from "../pages/ChatPage";
import { RepositoriesPage } from "../pages/RepositoriesPage";

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<RepositoriesPage />} />
        <Route path="repos/:repoId/chat" element={<ChatPage />} />
      </Route>
    </Routes>
  );
}
