import { findTemplate } from '../lib/templates';

/** Reminds the person that the draft began as an example. Not part of the brief. */
export function TemplateNotice({ id }: { id: string | undefined }) {
  const template = findTemplate(id);
  if (!template) return null;
  return (
    <p className="small page-note">
      This started from the {template.name} example. Replace its details with your own.
    </p>
  );
}
