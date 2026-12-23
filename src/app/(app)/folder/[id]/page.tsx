import { Suspense } from "react";
import { FolderView } from "@/components/folder-view";

export default function Page() {
  return (
    <Suspense fallback={<p className="p-10 text-center">Opening folder…</p>}>
      <FolderView />
    </Suspense>
  );
}
