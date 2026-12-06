import { useState } from "react"

// A list of questions. Click one to open its answer; only one stays open at a time.
// items looks like: [{ question: "...", answer: "..." }]
const Accordion = ({ items }) => {
  const [openIndex, setopenIndex] = useState(0) // the first one starts open

  const toggle = (index) => {
    if (openIndex == index) {
      setopenIndex(-1) // clicking the open one closes it
    } else {
      setopenIndex(index)
    }
  }

  return (
    <div className="ia-accordion">
      {items.map((item, index) => {
        const isOpen = openIndex == index
        return (
          <div className={isOpen ? "ia-accordion-item open" : "ia-accordion-item"} key={index}>
            <button type="button" className="ia-accordion-question" onClick={() => toggle(index)} aria-expanded={isOpen}>
              <span>{item.question}</span>
              <i className={isOpen ? "bi bi-dash-lg" : "bi bi-plus-lg"}></i>
            </button>
            {isOpen && <div className="ia-accordion-answer">{item.answer}</div>}
          </div>
        )
      })}
    </div>
  )
}

export default Accordion
