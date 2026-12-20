export function ToriText({ text }: { text: string }) {
  const parts = text.split(/(\*\*(?!\s)[^*\r\n]+?\*\*|\*(?!\s)[^*\r\n]+?\*)/u);
  return (
    <span className="mt-text">
      {parts.map((part, index) => {
        if (index % 2 === 0) return part;
        if (part.startsWith('**')) return <strong key={index}>{part.slice(2, -2)}</strong>;
        return <em key={index}>{part.slice(1, -1)}</em>;
      })}
    </span>
  );
}
