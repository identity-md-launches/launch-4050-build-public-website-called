const BUG_URL = 'https://x.com/BriefSmithIMD';

export function BugLink() {
  return (
    <a className="text-link small" href={BUG_URL} target="_blank" rel="noopener noreferrer">
      Report a bug<span className="visually-hidden"> on X in a new tab</span>
    </a>
  );
}
