import { useState } from 'react';
import { CloudSun, CreditCard, Mail, MessageSquareText } from 'lucide-react';
import { DataTable } from '../decisionTree/Visuals';

export function Meaning() {
  return <>
    <p><strong>การจำแนกประเภทข้อมูล (Classification)</strong> คือการสอนแบบจำลองด้วยตัวอย่างที่รู้คำตอบ แล้วให้ทำนายว่าข้อมูลใหม่อยู่ในคลาสไหน เช่น อีเมลฉบับใหม่เป็นสแปมหรือปกติ วิธีนี้เรียกว่า <strong>การเรียนรู้แบบมีผู้สอน</strong></p>
    <DataTable caption="ตัวอย่างอีเมลที่ใช้ฝึก" headers={['หัวเรื่อง (Feature)', 'มีลิงก์ (Feature)', 'ประเภทอีเมล (Label)']} rows={[
      ['รับรางวัลฟรี', 'มี', 'สแปม'], ['แจ้งเวลาเรียน', 'ไม่มี', 'ปกติ'],
      ['โปรโมชันพิเศษ', 'มี', 'สแปม'], ['ส่งงานกลุ่ม', 'ไม่มี', 'ปกติ'],
    ]}/>
    <dl className="classification-glossary dt-terms">
      <div><dt>Feature</dt><dd>ข้อมูลที่ใช้ทำนาย เช่น หัวเรื่องและการมีลิงก์</dd></div>
      <div><dt>Target</dt><dd>สิ่งที่อยากทำนาย เช่น ประเภทอีเมล</dd></div>
      <div><dt>Class</dt><dd>คำตอบที่เป็นไปได้ เช่น สแปมหรือปกติ</dd></div>
      <div><dt>Label</dt><dd>คำตอบจริงของแต่ละรายการ เช่น อีเมลแจ้งเวลาเรียนถูกกำกับว่า “ปกติ”</dd></div>
    </dl>
    <div className="dt-reading-grid">
      <article className="dt-box"><h3>สองคลาส · Binary</h3><p>เลือกหนึ่งใน 2 คลาส เช่น สแปมหรือปกติ</p></article>
      <article className="dt-box"><h3>หลายคลาส · Multiclass</h3><p>เลือกหนึ่งใน 3 คลาสขึ้นไป เช่น รีวิวเชิงบวก เป็นกลาง หรือเชิงลบ</p></article>
    </div>
    <p className="dt-note"><strong>จำง่าย ๆ</strong> ถ้าคำตอบเป็นหมวดหมู่ เช่น ประเภทอีเมล คือ Classification ถ้าคำตอบเป็นตัวเลขต่อเนื่อง เช่น อุณหภูมิพรุ่งนี้ คือ Regression</p>
  </>;
}

const useCases = [
  [Mail, 'อีเมล', 'หัวเรื่อง เนื้อหา ลิงก์', 'ประเภทอีเมล', 'สแปม / ปกติ', 'แยกข้อความน่าสงสัยไว้ตรวจ'],
  [CreditCard, 'ธุรกรรม', 'ยอดเงินและรูปแบบการทำรายการ', 'ผลที่ยืนยันหลังตรวจ', 'ทุจริต / ปกติ', 'ส่งรายการเสี่ยงให้เจ้าหน้าที่'],
  [CloudSun, 'การแข่งขันเบสบอล', 'ท้องฟ้า อุณหภูมิ ความชื้น ลม', 'การจัดการแข่งขัน', 'จัด / ไม่จัด', 'ช่วยวางแผนตามสภาพอากาศ'],
  [MessageSquareText, 'รีวิวสินค้า', 'ข้อความรีวิว', 'น้ำเสียงที่ผู้ตรวจระบุ', 'บวก / กลาง / ลบ', 'เลือกรีวิวที่ควรอ่านและติดตาม'],
] as const;

export function Applications() {
  const [guess, setGuess] = useState<number>();
  const answers = ['ยอดเงินที่ชำระ', 'สถานะว่าเคยถูกส่งตรวจ', 'ผลยืนยันว่าทุจริตหรือปกติ'];
  return <>
    <p>เริ่มจากถามว่า <strong>อยากทำนายอะไร</strong> แล้วกำหนดคลาสให้ตรงกับงาน จากนั้นเลือกข้อมูลที่มีอยู่ก่อนทำนายเป็น Feature</p>
    <div className="dt-reading-grid">
      {useCases.map(([Icon, name, features, target, classes, action]) => <article className="dt-box classification-case" key={name}>
        <h3><Icon size={19} aria-hidden="true"/>{name}</h3>
        <dl><div><dt>ข้อมูลเข้า</dt><dd>{features}</dd></div><div><dt>เป้าหมาย</dt><dd>{target}</dd></div><div><dt>คลาส</dt><dd>{classes}</dd></div></dl>
        <p>{action}</p>
      </article>)}
    </div>
    <article className="dt-box"><h3>ลองเลือกคำตอบที่จะใช้ฝึก</h3>
      <p>ถ้าระบบต้องทำนายว่าธุรกรรมใหม่ทุจริตไหม ควรใช้อะไรเป็นคำตอบจริงในข้อมูลย้อนหลัง?</p>
      <div className="dt-stepper" role="group" aria-label="คำตอบจริงของธุรกรรม">{answers.map((answer, i) => <button key={answer} type="button" aria-pressed={guess === i} aria-current={guess === i ? 'true' : undefined} onClick={() => setGuess(i)}>{answer}</button>)}</div>
      {guess !== undefined && <p className="dt-step-result" data-outcome={guess === 2} role="status">{[
        'ยอดเงินเป็นข้อมูลช่วยทำนาย ลองมองหาคำตอบที่เจ้าหน้าที่ตรวจยืนยันแล้ว',
        'สถานะส่งตรวจบอกว่ารายการถูกคัดไว้ ผลตรวจจึงจะบอกว่าทุจริตจริงไหม',
        'ถูกต้อง ผลที่เจ้าหน้าที่ยืนยันตรงกับสิ่งที่ระบบต้องทำนาย',
      ][guess]}</p>}
    </article>
  </>;
}

export function Workflow() {
  const steps = [
    { title: 'สร้างแบบจำลอง', text: 'กำหนดว่าจะทำนายประเภทอีเมล แล้วแยกอีเมลที่รู้ผลออกเป็นชุดฝึกกับชุดทดสอบ ให้อัลกอริทึมเรียนจากทั้งคุณลักษณะและป้ายกำกับของชุดฝึก' },
    { title: 'ทดสอบประสิทธิภาพ', text: 'ส่งเฉพาะคุณลักษณะจากชุดทดสอบให้แบบจำลองทาย แล้วเปิดป้ายกำกับจริงมาเทียบ เพื่อดูว่าทายข้อมูลที่ไม่ได้ใช้ฝึกได้แค่ไหน' },
    { title: 'ทำนายข้อมูลใหม่', text: 'เมื่อผลทดสอบเหมาะกับงาน ให้อีเมลใหม่ผ่านตัวกรอง ใช้คุณลักษณะรูปแบบเดียวกับตอนฝึก แล้วรับผลเป็นสแปมหรือปกติ' },
  ];
  return <>
    <p>จากอีเมลที่รู้คำตอบแล้ว ไปจนถึงการทำนายอีเมลฉบับใหม่</p>
    <ol className="dt-reading-steps classification-workflow">
      {steps.map(({ title, text }) => <li key={title}><h3>{title}</h3><p>{text}</p></li>)}
    </ol>
    <DataTable caption="แบ่งข้อมูลแบบไหนดี" headers={['ตัวอย่างสัดส่วน', 'ใช้แต่ละชุดอย่างไร']} rows={[
      ['70:30 หรือ 80:20', 'ชุดฝึกใช้เรียนรู้ · ชุดทดสอบใช้วัดผล'],
      ['60:20:20', 'ชุดฝึกใช้เรียนรู้ · ชุดตรวจสอบใช้เลือกหรือปรับแบบจำลอง · ชุดทดสอบเก็บไว้วัดผลครั้งสุดท้าย'],
    ]}/>
    <p className="dt-note"><strong>อัลกอริทึม</strong> คือวิธีเรียนรู้ ส่วน <strong>แบบจำลอง</strong> คือผลที่ฝึกเสร็จและใช้ทำนายจริง วิธีเรียนรู้ต่างกันจึงอาจตอบต่างกันจากข้อมูลเดียวกัน เวลาเปรียบเทียบให้ใช้การแบ่งข้อมูลเดียวกันและเลือกตัวชี้วัดให้ตรงกับงาน เช่น ใช้ Recall ถ้าอยากลดสแปมที่หลุด</p>
  </>;
}
