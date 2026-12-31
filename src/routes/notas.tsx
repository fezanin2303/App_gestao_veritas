import { createFileRoute, Navigate } from "@tanstack/react-router";

export const Route = createFileRoute("/notas")({
  component: () => <Navigate to="/caixa" />,
});
