export const kmeansStageLabels = [
  'กำหนด Centroid',
  'คำนวณระยะและจัดกลุ่ม',
  'อัปเดต Centroid',
  'ตรวจว่าควรทำซ้ำหรือหยุด',
] as const;

export function StageIndicator({ current }: { current: number }) {
  return <ol className="km-stages" aria-label="ขั้นตอน K-Means">
    {kmeansStageLabels.map((label, index) =>
      <li key={label} aria-current={index === current ? 'step' : undefined}>{index + 1}. {label}</li>
    )}
  </ol>;
}
