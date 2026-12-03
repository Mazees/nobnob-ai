import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";

export default function ChatMarkdown({ content }) {
  return (
    <div className="min-w-0 wrap-anywhere [&_blockquote]:border-s-2 [&_blockquote]:border-border [&_blockquote]:ps-3 [&_h1]:text-lg [&_h2]:text-base [&_:is(h1,h2,h3,h4,h5,h6)]:font-semibold [&_hr]:border-border [&_li+li]:mt-1 [&_ol]:list-decimal [&_ul]:list-disc [&_:is(ol,ul)]:ps-5 [&_:is(th,td)]:border [&_:is(th,td)]:border-border [&_:is(th,td)]:px-3 [&_:is(th,td)]:py-1 [&_th]:bg-accent [&>*+*]:mt-2">
      <Markdown
        skipHtml
        disallowedElements={["img"]}
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ href, children }) => (
            <a href={href} className="text-primary underline underline-offset-2" target="_blank" rel="noopener noreferrer">
              {children}
            </a>
          ),
          pre: ({ children }) => (
            <pre className="overflow-x-auto rounded-control bg-accent p-3 text-xs leading-6">{children}</pre>
          ),
          code: ({ children, className }) => (
            <code className={"rounded bg-accent px-1 font-mono text-[0.9em] " + (className ?? "")}>{children}</code>
          ),
          table: ({ children }) => (
            <div className="overflow-x-auto rounded-control border border-border bg-surface">
              <table className="w-full border-collapse text-sm">{children}</table>
            </div>
          ),
        }}
      >
        {content}
      </Markdown>
    </div>
  );
}
