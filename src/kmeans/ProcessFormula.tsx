import { useId, useState } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';

const formulas = {
  distance: {
    title: 'ระยะทางแบบยูคลิด (Euclidean Distance)',
    equation: '\\htmlData{term=distance}{d} = \\sqrt{(\\htmlData{term=centroid}{x_2}-\\htmlData{term=point}{x_1})^2+(\\htmlData{term=centroid}{y_2}-\\htmlData{term=point}{y_1})^2}',
    terms: [
      { id: 'distance', symbol: 'd', label: 'ระยะทางระหว่างข้อมูลสองรายการ', help: 'ความยาวเส้นตรงระหว่างจุดข้อมูลกับ Centroid หนึ่งตัว ใช้ค่าที่ได้เทียบกับระยะถึง Centroid ตัวอื่น' },
      { id: 'point', symbol: '(x₁, y₁)', label: 'พิกัดข้อมูลรายการที่ 1', help: 'ในตัวอย่าง K-Means คู่นี้คือจุดข้อมูล x₁ เป็นพิกัดแนวนอน และ y₁ เป็นพิกัดแนวตั้ง' },
      { id: 'centroid', symbol: '(x₂, y₂)', label: 'พิกัดข้อมูลรายการที่ 2', help: 'ในตัวอย่าง K-Means คู่นี้คือ Centroid ที่กำลังเทียบ เปลี่ยนค่า x₂ และ y₂ เมื่อวัดระยะถึง Centroid ตัวถัดไป' },
    ],
    method: 'นำพิกัดแต่ละแกนมาหาผลต่าง ยกกำลังสอง รวมค่า แล้วถอดรากที่สอง เพื่อหาระยะทางระหว่างจุดข้อมูลกับ Centroid',
  },
  mean: {
    title: 'การคำนวณศูนย์กลางใหม่',
    equation: '\\htmlData{term=centroid}{C_{\\mathrm{new}}} = \\left(\\frac{\\htmlData{term=point}{\\sum x_i}}{\\htmlData{term=count}{n}},\\;\\frac{\\htmlData{term=ysum}{\\sum y_i}}{\\htmlData{term=count}{n}}\\right)',
    terms: [
      { id: 'point', symbol: 'Σxᵢ', label: 'ผลรวมพิกัด X ของสมาชิกในกลุ่ม', help: 'นำพิกัดแนวนอนของสมาชิกทุกจุดในกลุ่มเดียวกันมาบวก แล้วใช้หาค่าเฉลี่ยแกน X' },
      { id: 'ysum', symbol: 'Σyᵢ', label: 'ผลรวมพิกัด Y ของสมาชิกในกลุ่ม', help: 'นำพิกัดแนวตั้งของสมาชิกทุกจุดในกลุ่มเดียวกันมาบวก แล้วใช้หาค่าเฉลี่ยแกน Y' },
      { id: 'count', symbol: 'n', label: 'จำนวนสมาชิกในกลุ่ม', help: 'นับเฉพาะสมาชิกของกลุ่มที่กำลังคำนวณ เช่น ถ้ากลุ่มมีสมาชิก 3 จุด ให้หารทั้งสองแกนด้วย 3 ส่วน K คือจำนวนกลุ่มทั้งหมด' },
      { id: 'centroid', symbol: 'C new', label: 'พิกัด Centroid ใหม่', help: 'พิกัดคู่ที่ได้จากค่าเฉลี่ย X และ Y เป็นตำแหน่งใหม่ของจุดศูนย์กลางของกลุ่ม' },
    ],
    method: 'นำพิกัด X ของสมาชิกทุกจุดมาหาค่าเฉลี่ย และนำพิกัด Y มาหาค่าเฉลี่ยแยกกัน จากนั้นใช้ค่าเฉลี่ยทั้งสองเป็นตำแหน่ง Centroid ใหม่',
  },
} as const;

type FormulaKind = keyof typeof formulas;
const rendered = Object.fromEntries(Object.entries(formulas).map(([kind, { equation }]) => [kind, { __html: katex.renderToString(equation, {
  displayMode: true,
  output: 'htmlAndMathml',
  trust: context => context.command === '\\htmlData',
  strict: 'ignore',
}) }])) as Record<FormulaKind, { __html: string }>;

const termFrom = (target: EventTarget | null) => target instanceof Element
  ? target.closest<HTMLElement>('[data-term]')?.dataset.term
  : undefined;

export function ProcessFormula({ kind }: { kind: FormulaKind }) {
  const formula = formulas[kind];
  const titleId = useId();
  const tooltipId = useId();
  const [hovered, setHovered] = useState<string>();
  const [focused, setFocused] = useState<string>();
  const [pinned, setPinned] = useState<string>();
  const selected = formula.terms.find(term => term.id === (hovered ?? focused ?? pinned));

  function toggle(term: string) {
    setPinned(current => current === term ? undefined : term);
    setHovered(undefined);
    setFocused(undefined);
  }

  return <section className="km-process-formula" aria-labelledby={titleId} onKeyDown={event => {
    if (event.key === 'Escape') {
      setHovered(undefined);
      setFocused(undefined);
      setPinned(undefined);
    }
  }}>
    <h4 id={titleId}>{formula.title}</h4>
    <div className="km-process-equation" data-selected={selected?.id}
      onPointerOver={event => { if (event.pointerType === 'mouse') setHovered(termFrom(event.target)); }}
      onPointerLeave={() => setHovered(undefined)}
      onClick={event => { const term = termFrom(event.target); if (term) toggle(term); }}
      dangerouslySetInnerHTML={rendered[kind]}/>
    {kind === 'mean' && <p className="km-process-attribution">การเขียนสูตรจากหลักการหาค่าเฉลี่ยเพื่อช่วยอธิบาย สำหรับข้อมูล 2 มิติ ตามหัวข้อ 3.3.3</p>}
    <ul className="km-process-terms" aria-label="ความหมายของตัวแปร">
      {formula.terms.map(term => <li key={term.id}>
        <button type="button" className="km-process-symbol" data-term={term.id} aria-pressed={pinned === term.id}
          aria-label={term.symbol}
          aria-describedby={selected?.id === term.id ? tooltipId : undefined}
          onPointerEnter={event => { if (event.pointerType === 'mouse') setHovered(term.id); }}
          onPointerLeave={() => setHovered(undefined)}
          onFocus={() => setFocused(term.id)}
          onBlur={() => setFocused(undefined)}
          onClick={() => toggle(term.id)}>
          {term.id === 'centroid' && kind === 'mean' ? <>C<sub>new</sub></> : term.symbol}
        </button>
        <span>{term.label}</span>
      </li>)}
    </ul>
    <div className="km-process-help" data-open={!!selected}>
      {selected ? <p id={tooltipId} role="tooltip">{selected.help}</p> : <p>แตะหรือชี้สัญลักษณ์เพื่อดูว่าค่านี้ใช้ทำอะไร</p>}
    </div>
    <p className="km-process-method">{formula.method}</p>
  </section>;
}
