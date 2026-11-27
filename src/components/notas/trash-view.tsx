"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Trash2 } from "lucide-react";
import { restoreNodeAction, restoreRepoAction } from "@/app/notas/actions";
import { NOTE_ERRORS } from "@/lib/note-messages";
import { ToastBar, darkBtnGhost, type Toast } from "./dlg";
import { FileGlyph, FolderGlyph } from "./icons";
import { PixelFolder } from "./pixel-folder";

type Repo = { id: string; name: string; files: number; deletedAt: string };
type Node = {
  id: string;
  kind: "folder" | "file";
  name: string;
  icon: string | null;
  repoId: string;
  repoName: string;
  path: string[];
  files: number;
  deletedAt: string;
};

const plural = (n: number) => `${n} ${n === 1 ? "arquivo" : "arquivos"}`;

/** "agora", "há 5 min", "há 3 h", "ontem", "há 4 dias", ou a data. */
function since(iso: string, now = Date.now()) {
  const min = Math.floor((now - new Date(iso).getTime()) / 60000);
  if (min < 1) return "agora";
  if (min < 60) return `há ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `há ${h} h`;
  const d = Math.floor(h / 24);
  if (d === 1) return "ontem";
  if (d < 30) return `há ${d} dias`;
  return new Date(iso).toLocaleDateString("pt-BR");
}

function Row({
  icon,
  name,
  detail,
  deletedAt,
  busy,
  onRestore,
}: {
  icon: React.ReactNode;
  name: string;
  detail: string;
  deletedAt: string;
  busy: boolean;
  onRestore: () => void;
}) {
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-[#232a35] px-1 py-2.5">
      <span className="flex-none">{icon}</span>
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-medium text-[#e6edf3]">{name}</div>
        <div className="truncate text-xs text-[#8b949e]">{detail}</div>
        <div suppressHydrationWarning className="text-xs text-[#6e7a8a] md:hidden">
          apagado {since(deletedAt)}
        </div>
      </div>
      <span
        suppressHydrationWarning
        className="text-xs text-[#6e7a8a] max-md:hidden"
        title={new Date(deletedAt).toLocaleString("pt-BR")}
      >
        apagado {since(deletedAt)}
      </span>
      <button type="button" disabled={busy} onClick={onRestore} className={darkBtnGhost}>
        Restaurar
      </button>
    </li>
  );
}

/** Lixeira de Notas: lista o que foi apagado e deixa restaurar. */
export function TrashView({ repos, nodes }: { repos: Repo[]; nodes: Node[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const closeToast = useCallback(() => setToast(null), []);

  const restore = async (id: string, label: string, run: () => Promise<{ ok: boolean; error?: string }>) => {
    setBusy(id);
    const r = await run();
    setBusy(null);
    if (!r.ok) return setError(r.error ?? "invalid");
    setError(null);
    setToast({ text: `“${label}” restaurado` });
    router.refresh();
  };

  const empty = repos.length === 0 && nodes.length === 0;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex h-[34px] flex-none items-center gap-2 border-b border-[#2f6a96] bg-[#1b1f27] px-3">
        <Link href="/notas" aria-label="Voltar para os repositórios" className="text-[#9fb6cc] hover:text-[#19e6ff]">
          <ArrowLeft size={16} />
        </Link>
        <span className="font-retro text-[17px] uppercase tracking-[0.2em] text-[#19e6ff]">Lixeira</span>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        <p className="mb-4 max-w-xl text-xs text-[#8b949e]">
          O que você apagou em Notas fica aqui. Restaurar devolve o item ao lugar de onde saiu (se a pasta de origem
          também foi apagada, ele volta para a raiz do repositório). Se já existir algo com o mesmo nome, ele volta como
          “(restaurado)”.
        </p>

        {error && (
          <p role="alert" className="mb-3 text-xs text-[#f27d7d]">
            {NOTE_ERRORS[error] ?? NOTE_ERRORS.invalid}
          </p>
        )}

        {empty && (
          <div className="flex max-w-md items-center gap-3 border border-[#2f3744] bg-[#1b1f27] p-4 text-sm text-[#9aa5b4]">
            <Trash2 size={20} className="flex-none text-[#6e7a8a]" />A lixeira está vazia.
          </div>
        )}

        {repos.length > 0 && (
          <section className="mb-6 max-w-3xl">
            <h2 className="mb-1 text-xs uppercase tracking-wider text-[#8b949e]">Repositórios</h2>
            <ul>
              {repos.map((r) => (
                <Row
                  key={r.id}
                  icon={
                    <span className="block h-[22px] w-[28px] overflow-hidden">
                      <PixelFolder className="origin-top-left scale-[0.44]" />
                    </span>
                  }
                  name={r.name}
                  detail={`Repositório inteiro · ${plural(r.files)}`}
                  deletedAt={r.deletedAt}
                  busy={busy === r.id}
                  onRestore={() => restore(r.id, r.name, () => restoreRepoAction({ repoId: r.id }))}
                />
              ))}
            </ul>
          </section>
        )}

        {nodes.length > 0 && (
          <section className="max-w-3xl">
            <h2 className="mb-1 text-xs uppercase tracking-wider text-[#8b949e]">Pastas e arquivos</h2>
            <ul>
              {nodes.map((n) => (
                <Row
                  key={n.id}
                  icon={n.kind === "folder" ? <FolderGlyph name={n.name} icon={n.icon} size={18} /> : <FileGlyph name={n.name} size={18} />}
                  name={n.name}
                  detail={`em ${[n.repoName, ...n.path].join(" / ")}${n.kind === "folder" ? ` · ${plural(n.files)}` : ""}`}
                  deletedAt={n.deletedAt}
                  busy={busy === n.id}
                  onRestore={() => restore(n.id, n.name, () => restoreNodeAction({ nodeId: n.id }))}
                />
              ))}
            </ul>
          </section>
        )}
      </div>
      <ToastBar toast={toast} onClose={closeToast} />
    </div>
  );
}
