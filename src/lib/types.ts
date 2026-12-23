export type Profile = {
  id: string;
  name: string;
  birthday: string | null;
  theme: string;
  push_subscription: unknown;
};

export type Folder = {
  id: string;
  user_id: string;
  name: string;
  emoji: string;
  password_hash: string | null;
  is_default: boolean;
  sort_order: number;
};

export type Note = { id: string; photo_id: string; text: string; note_date: string | null };

export type Photo = {
  id: string;
  user_id: string;
  folder_id: string;
  storage_path: string;
  is_favourite: boolean;
  /** Set while the photo is in Trash. */
  deleted_at: string | null;
  created_at: string;
  /** notes.photo_id is unique, so PostgREST returns one object or null. */
  notes: Note | null;
  url: string;
};

/** The default "Private Photos" folder must always have a password. */
export function requiresPassword(folder: Folder) {
  return folder.is_default && folder.sort_order === 2;
}

export function isProtected(folder: Folder) {
  return folder.password_hash !== null || requiresPassword(folder);
}
