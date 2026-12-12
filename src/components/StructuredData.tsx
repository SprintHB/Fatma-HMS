export default function StructuredData({ nodes }: { nodes: object[] }) {
  // CMS text must never close the script element.
  const data = JSON.stringify({
    "@context": "https://schema.org",
    "@graph": nodes,
  }).replace(/</g, "\\u003c");
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: data }}
    />
  );
}
