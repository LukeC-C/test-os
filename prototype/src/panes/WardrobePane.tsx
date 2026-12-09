import { makeThumbnail } from '../shopping/thumbnail';
import { unreadable, useWardrobeStore } from '../shopping/wardrobeStore';
import type { PaneProps } from '../workspace/registry';
import './shopping.css';

/** Wardrobe photos (spec §9.5): stored as small thumbnails so they fit in local storage. */
export default function WardrobePane(_: PaneProps) {
  const { photos, error, add, remove, setError } = useWardrobeStore();
  // One unreadable file (an iPhone HEIC photo, say) is named in the alert; the rest still go in.
  const onFiles = async (files: FileList | null) => {
    const failed: string[] = [];
    for (const f of Array.from(files ?? [])) {
      try {
        add(await makeThumbnail(f));
      } catch {
        failed.push(f.name);
      }
    }
    if (failed.length) setError(unreadable(failed));
  };
  return (
    <div className="pane-body">
      <h3 className="pane-title">Wardrobe</h3>
      {error && (
        <p className="wardrobe__error" role="alert">
          {error}
        </p>
      )}
      <div className="wardrobe__grid">
        <label className="wardrobe__add">
          <span aria-hidden="true">+</span>
          <span className="wardrobe__add-text">Add photos</span>
          <input
            type="file"
            accept="image/*"
            multiple
            aria-label="Add photos"
            onChange={(e) => {
              void onFiles(e.target.files);
              e.target.value = '';
            }}
          />
        </label>
        {photos.map((p, i) => (
          <figure key={p.id} className="wardrobe__item">
            <img src={p.dataUrl} alt={`Wardrobe photo ${i + 1}`} />
            <button className="wardrobe__remove" aria-label={`Remove photo ${i + 1}`} onClick={() => remove(p.id)}>
              ×
            </button>
          </figure>
        ))}
      </div>
    </div>
  );
}
