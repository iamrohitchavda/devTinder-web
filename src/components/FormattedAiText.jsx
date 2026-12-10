// AI responses may contain simple Markdown. Render text as React elements so
// generated content is never interpreted as HTML.
const inline = (text) =>
  text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g).map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**"))
      return <strong key={index}>{part.slice(2, -2)}</strong>;
    if (part.startsWith("*") && part.endsWith("*"))
      return <em key={index}>{part.slice(1, -1)}</em>;
    return part;
  });

export default function FormattedAiText({ text }) {
  const lines = text.split(/\r?\n/);
  const blocks = [];
  let bullets = [];
  const flush = () => {
    if (bullets.length) {
      blocks.push(
        <ul className="list-disc pl-5 space-y-2" key={`list-${blocks.length}`}>
          {bullets.map((item, index) => (
            <li key={index}>{inline(item)}</li>
          ))}
        </ul>,
      );
      bullets = [];
    }
  };
  lines.forEach((line) => {
    const trimmed = line.trim();
    if (/^[-*]\s+/.test(trimmed)) {
      bullets.push(trimmed.replace(/^[-*]\s+/, ""));
      return;
    }
    flush();
    if (trimmed)
      blocks.push(
        <p key={`paragraph-${blocks.length}`}>
          {inline(trimmed.replace(/^#{1,6}\s+/, ""))}
        </p>,
      );
  });
  flush();
  return <div className="mt-3 space-y-3 text-sm leading-relaxed">{blocks}</div>;
}
