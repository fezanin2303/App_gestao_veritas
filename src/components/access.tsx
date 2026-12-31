import { useState } from "react";
import { toast } from "sonner";
import { ROLE_LABEL, type Role } from "@/lib/finance/data";
import { useFinance } from "@/lib/finance/store";

export function AccessGate({ children }: { children: React.ReactNode }) {
  const users = useFinance((state) => state.users);
  const sessionUserId = useFinance((state) => state.sessionUserId);
  const logged = users.some((item) => item.id === sessionUserId);
  if (users.length === 0) return <FirstAccess />;
  if (!logged) return <Login />;
  return children;
}

function FirstAccess() {
  const createUser = useFinance((state) => state.createUser);
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  return (
    <Screen title="Primeiro acesso" text="Crie o admin. Depois ele cadastra a secretária e a gestão. Cada pessoa entra com o próprio nome.">
      <form
        className="space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          const error = createUser({ name, role: "admin", password });
          if (error) toast.error(error);
        }}
      >
        <input className={field} value={name} onChange={(event) => setName(event.target.value)} placeholder="Seu nome" required />
        <input className={field} type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Senha" required />
        <button type="submit" className="h-11 w-full rounded-xl bg-mint text-sm font-semibold text-white">
          Entrar como admin
        </button>
      </form>
    </Screen>
  );
}

function Login() {
  const login = useFinance((state) => state.login);
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  return (
    <Screen title="Entrar" text="O perfil vem da pessoa, não de um botão na tela.">
      <form
        className="space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          const error = login(name, password);
          if (error) toast.error(error);
        }}
      >
        <input className={field} value={name} onChange={(event) => setName(event.target.value)} placeholder="Nome" required />
        <input className={field} type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Senha" required />
        <button type="submit" className="h-11 w-full rounded-xl bg-mint text-sm font-semibold text-white">
          Entrar
        </button>
      </form>
    </Screen>
  );
}

export function UserAdmin() {
  const users = useFinance((state) => state.users);
  const createUser = useFinance((state) => state.createUser);
  const removeUser = useFinance((state) => state.removeUser);
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("secretaria");
  return (
    <div className="rounded-2xl border border-line p-4">
      <h2 className="text-sm font-semibold text-fg">Pessoas</h2>
      <ul className="mt-3 divide-y divide-line">
        {users.map((item) => (
          <li key={item.id} className="flex items-center justify-between py-2 text-sm">
            <span>
              {item.name} · {ROLE_LABEL[item.role]}
            </span>
            <button
              type="button"
              className="text-muted"
              onClick={() => {
                const error = removeUser(item.id);
                if (error) toast.error(error);
              }}
            >
              Excluir
            </button>
          </li>
        ))}
      </ul>
      <form
        className="mt-3 grid gap-2 sm:grid-cols-4"
        onSubmit={(event) => {
          event.preventDefault();
          const error = createUser({ name, role, password });
          if (error) toast.error(error);
          else {
            setName("");
            setPassword("");
          }
        }}
      >
        <input className={field} value={name} onChange={(event) => setName(event.target.value)} placeholder="Nome" required />
        <input className={field} type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Senha" required />
        <select className={field} value={role} onChange={(event) => setRole(event.target.value as Role)}>
          <option value="secretaria">Secretária</option>
          <option value="gestor">Gestor</option>
          <option value="admin">Admin</option>
        </select>
        <button type="submit" className="h-11 rounded-xl bg-fg text-sm font-semibold text-white">
          Criar
        </button>
      </form>
    </div>
  );
}

function Screen({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#e4e4e4] px-4">
      <div className="w-full max-w-sm border border-line bg-white">
        <div className="flex h-9 items-center bg-mint px-3">
          <span className="text-xs font-semibold text-white">Fluxo</span>
        </div>
        <div className="p-4">
          <h1 className="text-sm font-semibold text-fg">{title}</h1>
          <p className="mt-1 mb-4 text-xs text-muted">{text}</p>
          {children}
        </div>
      </div>
    </div>
  );
}

const field = "h-11 w-full rounded-xl border border-line bg-white px-3 text-sm";
