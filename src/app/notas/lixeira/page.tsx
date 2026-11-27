import { AppShell } from "@/components/app-shell";
import { TrashView } from "@/components/notas/trash-view";
import { verifySession } from "@/lib/dal";
import { listTrash } from "@/lib/notes";
import { loadShell } from "@/lib/shell";

export const metadata = { title: "Lixeira · Notas · Only-Tasks" };

export default async function LixeiraPage() {
  const user = await verifySession();
  const [shell, trash] = await Promise.all([loadShell(user.id), listTrash(user.id)]);

  return (
    <AppShell active="notas" expanded={shell.expanded} date={shell.today} progress={shell.progress}>
      <article className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden border border-[#2f6a96] bg-[#14181d] text-[#cdd5df]">
        <TrashView
          repos={trash.repos.map((r) => ({ ...r, deletedAt: r.deletedAt.toISOString() }))}
          nodes={trash.nodes.map((n) => ({ ...n, deletedAt: n.deletedAt.toISOString() }))}
        />
      </article>
    </AppShell>
  );
}
