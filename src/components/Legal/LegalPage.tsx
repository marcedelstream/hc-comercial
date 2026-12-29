import { formatDescription } from "@/utils/formatDescription";
import type { LegalContent } from "@/lib/legal";

export default function LegalPage({ title, content }: { title: string; content: LegalContent }) {
  return (
    <div className="max-w-3xl px-4 py-16 mx-auto sm:px-8 xl:px-0">
      <h1 className="mb-2 text-3xl font-bold text-dark">{title}</h1>
      {content.updatedAt && <p className="text-sm text-gray-6">Última actualización: {content.updatedAt}</p>}

      {content.html ? (
        <div
          className="mt-10 prose prose-sm max-w-none text-dark-3 prose-headings:text-dark prose-h2:text-lg prose-strong:text-dark prose-a:text-dark"
          dangerouslySetInnerHTML={{ __html: formatDescription(content.html) }}
        />
      ) : (
        <p className="mt-10 text-dark-3">
          Estamos preparando este contenido. Si tenés alguna consulta, escribinos desde la página de{" "}
          <a href="/contacto" className="font-medium underline text-dark">contacto</a>.
        </p>
      )}
    </div>
  );
}
