import { Fragment } from 'react'
import { Link } from 'react-router'

/**
 * An AI answer as text: "## Heading" lines and **bold** become bold (the model uses them for
 * structure), and with linkItems each "#123" links to that listing. Everything else stays plain
 * text (no HTML). Newlines are kept; the container uses whitespace-pre-line.
 */
export function AssistantText({ text, linkItems = false }: { text: string; linkItems?: boolean }) {
  const lines = text.split('\n')
  return (
    <>
      {lines.map((line, lineIndex) => {
        const heading = /^#{1,6}\s+(.+)$/.exec(line)
        return (
          <Fragment key={lineIndex}>
            {heading ? <strong className="font-semibold">{heading[1].replaceAll('**', '')}</strong> : <InlineText text={line} linkItems={linkItems} />}
            {lineIndex < lines.length - 1 && '\n'}
          </Fragment>
        )
      })}
    </>
  )
}

function InlineText({ text, linkItems }: { text: string; linkItems: boolean }) {
  return (
    <>
      {text.split(/(\*\*[^*\n]+\*\*)/g).map((part, index) =>
        /^\*\*[^*\n]+\*\*$/.test(part) ? (
          <strong key={index} className="font-semibold">
            {part.slice(2, -2)}
          </strong>
        ) : (
          <Fragment key={index}>{linkItems ? <ItemLinks text={part} /> : part}</Fragment>
        ),
      )}
    </>
  )
}

function ItemLinks({ text }: { text: string }) {
  return (
    <>
      {text.split(/(#\d{1,10})/g).map((part, index) =>
        /^#\d+$/.test(part) ? (
          <Link key={index} to={`/items/${part.slice(1)}`} className="font-semibold text-brand-700 hover:underline">
            {part}
          </Link>
        ) : (
          <Fragment key={index}>{part}</Fragment>
        ),
      )}
    </>
  )
}
