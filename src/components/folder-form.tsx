"use client";

import { useState } from "react";
import { Modal } from "@/components/modal";
import { PasswordInput } from "@/components/password-input";
import { useGallery } from "@/components/providers/gallery";
import { hashPassword } from "@/lib/password";
import { removeFiles } from "@/lib/photos";
import { createClient } from "@/lib/supabase/client";
import { requiresPassword, type Folder } from "@/lib/types";

const EMOJIS = ["📁", "👥", "📷", "❤️", "👨‍👩‍👧", "🎉", "✈️", "🌿", "🐾", "🎓", "⭐", "🌸"];

/** Create a folder, or change an existing folder's name, emoji and password. */
export function FolderForm({
  folder,
  onClose,
  onDeleted,
}: {
  folder?: Folder;
  onClose: () => void;
  onDeleted?: () => void;
}) {
  const { userId, folders, reload, unlock } = useGallery();
  const [emoji, setEmoji] = useState(folder?.emoji ?? EMOJIS[0]);
  const [removePassword, setRemovePassword] = useState(false);
  /** Set once the person asks to delete, with the number of photos that would be lost. */
  const [confirmDelete, setConfirmDelete] = useState<{ total: number; trashed: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function run(work: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await work();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
      setBusy(false);
    }
  }

  function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name")).trim();
    const password = String(form.get("password") ?? "");
    void run(async () => {
      if (!name || !emoji.trim()) throw new Error("Please give the folder a name and an emoji.");
      const changes: Partial<Folder> = { name, emoji: emoji.trim() };
      if (password) changes.password_hash = await hashPassword(password);
      else if (removePassword) changes.password_hash = null;

      const supabase = createClient();
      const query = folder
        ? supabase.from("folders").update(changes).eq("id", folder.id)
        : supabase.from("folders").insert({
            ...changes,
            user_id: userId,
            sort_order: Math.max(0, ...folders.map((f) => f.sort_order)) + 1,
          });
      const { data, error } = await query.select("id").single();
      if (error) throw new Error("Could not save the folder.");
      // The person just typed this password, so keep the folder open.
      if (password) unlock(data.id);
      await reload();
      onClose();
    });
  }

  function askDelete() {
    if (!folder) return;
    void run(async () => {
      const count = () => createClient().from("photos").select("id", { count: "exact", head: true }).eq("folder_id", folder.id);
      const [all, trashed] = await Promise.all([count(), count().not("deleted_at", "is", null)]);
      if (all.error || trashed.error) throw new Error("Could not check the folder. Please try again.");
      setConfirmDelete({ total: all.count ?? 0, trashed: trashed.count ?? 0 });
      setBusy(false);
    });
  }

  function destroy() {
    if (!folder) return;
    void run(async () => {
      const supabase = createClient();
      // Files first: deleting the rows alone would leave them in storage.
      for (;;) {
        const { data, error } = await supabase.from("photos").select("id, storage_path").eq("folder_id", folder.id).limit(100);
        if (error) throw new Error("Could not delete the folder.");
        if (data.length === 0) break;
        await removeFiles(data.map((p) => p.storage_path));
        const removed = await supabase.from("photos").delete().in("id", data.map((p) => p.id));
        if (removed.error) throw new Error("Could not delete the folder.");
      }
      const { error } = await supabase.from("folders").delete().eq("id", folder.id);
      if (error) throw new Error("Could not delete the folder.");
      onDeleted?.();
      await reload();
    });
  }

  return (
    <Modal title={folder ? "Folder settings" : "New folder"} onClose={onClose}>
      <form onSubmit={save} className="space-y-4">
        <label className="label">Name
          <input className="field" name="name" required maxLength={40} defaultValue={folder?.name} placeholder="Family, or a cousin's name" />
        </label>
        <label className="label">Emoji
          <input className="field" value={emoji} onChange={(e) => setEmoji(e.target.value)} maxLength={16} />
        </label>
        <div className="flex flex-wrap gap-1">
          {EMOJIS.map((e) => (
            <button key={e} type="button" onClick={() => setEmoji(e)} aria-pressed={e === emoji} className="size-10 cursor-pointer rounded-xl text-xl aria-pressed:bg-accent/40">{e}</button>
          ))}
        </div>
        <PasswordInput
          label={folder?.password_hash ? "New password (leave empty to keep)" : "Password (optional)"}
          name="password"
          autoComplete="new-password"
          minLength={4}
        />
        {folder?.password_hash && !requiresPassword(folder) && (
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={removePassword} onChange={(e) => setRemovePassword(e.target.checked)} /> Remove the password
          </label>
        )}
        <p role="status" className="text-sm">{error}</p>
        <button className="btn w-full" disabled={busy}>{busy ? "Saving…" : "Save"}</button>
      </form>
      {folder && !folder.is_default && (
        <div className="mt-4 border-t border-ink/15 pt-4">
          {confirmDelete ? (
            <>
              <div role="alert" className="mb-3 rounded-2xl border-2 border-red-500 p-3 text-sm leading-6">
                <p className="font-semibold">⚠️ This is permanent. It does not go to Trash.</p>
                <p>
                  Deleting “{folder.name}” removes {confirmDelete.total} {confirmDelete.total === 1 ? "photo" : "photos"} and their notes forever
                  {confirmDelete.trashed > 0 ? `, including ${confirmDelete.trashed} already in Trash` : ""}.
                </p>
                <p>To keep any, move them to another folder first.</p>
              </div>
              <button type="button" className="btn-ghost w-full" disabled={busy} onClick={destroy}>Delete forever</button>
              <button type="button" className="btn mt-2 w-full" disabled={busy} onClick={() => setConfirmDelete(null)}>Keep the folder</button>
            </>
          ) : (
            <button type="button" className="btn-ghost w-full" disabled={busy} onClick={askDelete}>Delete folder</button>
          )}
        </div>
      )}
    </Modal>
  );
}
