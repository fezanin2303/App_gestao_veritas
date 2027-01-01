import { createFileRoute, Navigate } from "@tanstack/react-router";

export const Route = createFileRoute("/servicos")({
  component: () => <Navigate to="/cadastros/$tipo" params={{ tipo: "precos" }} />,
});
