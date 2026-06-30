export default function PolicyContent({ content }: { content: string }) {
  const sections = content
    .split(/\n{2,}/)
    .map((section) => section.trim())
    .filter(Boolean)

  return (
    <div className="prose prose-neutral prose-lg max-w-none">
      {sections.map((section, index) => (
        <p key={index} className="whitespace-pre-line">
          {section}
        </p>
      ))}
    </div>
  )
}
