import { Reveal } from '../lib/useReveal'

export default function SectionHeader({ index, eyebrow, title, lead, id }) {
  return (
    <Reveal as="div" className="section-head" id={id}>
      <div className="sh-top">
        {index && <span className="sh-index">{index}</span>}
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <span className="sh-line" aria-hidden="true" />
      </div>
      <h2 className="title">{title}</h2>
      {lead && <p className="lead" dangerouslySetInnerHTML={{ __html: lead }} />}
    </Reveal>
  )
}
