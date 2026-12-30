/** Shown when the browser refuses localStorage. */
export function StorageNotice() {
  return (
    <p className="storage-notice" role="status">
      Drafts are not saved in this browser. Keep this tab open until you copy your brief.
    </p>
  );
}
