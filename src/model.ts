export type Topic = { number: string; title: string; children?: Topic[] };
type Unit = { title: string; thai: string; color: string; topics: Topic[] };

export const units: Unit[] = [
  { title: 'Introduction to Data Mining', thai: 'ความรู้เบื้องต้นเกี่ยวกับการทำเหมืองข้อมูล', color: 'purple', topics: [
    { number: '1.1', title: 'ความหมายของการทำเหมืองข้อมูล' },
    { number: '1.2', title: 'การประยุกต์ใช้งาน' },
    { number: '1.3', title: 'กระบวนการทำเหมืองข้อมูล' },
  ] },
  { title: 'Data Preprocessing & Visualization', thai: 'การสำรวจและจัดเตรียมข้อมูล', color: 'blue', topics: [
    { number: '2.1', title: 'ข้อมูลและชนิดของข้อมูล' },
    { number: '2.2', title: 'การจัดเตรียมข้อมูล' },
    { number: '2.3', title: 'Data Visualization', children: [
      { number: '2.3.1', title: 'Histogram' },
      { number: '2.3.2', title: 'Boxplot' },
    ] },
  ] },
  { title: 'Classification', thai: 'การจำแนกประเภทข้อมูล', color: 'orange', topics: [
    { number: '3.1', title: 'ความหมาย' },
    { number: '3.2', title: 'การประยุกต์ใช้งาน' },
    { number: '3.3', title: 'ขั้นตอนการจำแนกข้อมูล' },
    { number: '3.4', title: 'Algorithms', children: [
      { number: '3.4.1', title: 'Decision Tree' },
      { number: '3.4.2', title: 'Naïve Bayes' },
      { number: '3.4.3', title: 'K-NN' },
      { number: '3.4.4', title: 'Neural Network' },
    ] },
    { number: '3.5', title: 'Model Evaluation' },
  ] },
  { title: 'Clustering', thai: 'การจัดกลุ่มข้อมูล', color: 'green', topics: [
    { number: '4.1', title: 'ความหมายของ Clustering' },
    { number: '4.2', title: 'การประยุกต์ใช้งาน' },
    { number: '4.3', title: 'Distance Function' },
    { number: '4.4', title: 'Algorithms', children: [
      { number: '4.4.1', title: 'K-Means Clustering' },
      { number: '4.4.2', title: 'Agglomerative Clustering' },
    ] },
    { number: '4.5', title: 'การประเมินผลการจัดกลุ่ม' },
  ] },
];

export const activityIds = ['lab', 'video', 'quiz'] as const;
export type ActivityId = typeof activityIds[number];
export type ReadingSection = 'topic' | ActivityId;
export const quizModes = ['pre', 'practice', 'post'] as const;
export type QuizMode = typeof quizModes[number];
export type Page = 'home' | 'lessons' | 'progress' | 'account' | 'quiz';
export const clusteringUnit = 3;
export const classificationUnit = 2;
export const decisionTreeTopic = '3.4.1';
export const decisionTreeSections = [
  { id: 'definition', title: 'Decision Tree คืออะไร' },
  { id: 'structure', title: 'องค์ประกอบของต้นไม้' },
  { id: 'entropy', title: 'Entropy และ Weighted Entropy' },
  { id: 'gain', title: 'Information Gain' },
  { id: 'build', title: 'ขั้นตอนการสร้างต้นไม้' },
  { id: 'rules', title: 'กฎ IF–THEN และการทำนาย' },
  { id: 'lab', title: 'ทดลอง Decision Tree' },
  { id: 'practice', title: 'แบบฝึกหัด Decision Tree' },
] as const;
export type DecisionTreeSectionId = typeof decisionTreeSections[number]['id'];
export const knnTopic = '3.4.3';
export const knnSections = [
  { id: 'definition', title: 'K-NN คืออะไร' },
  { id: 'components', title: 'องค์ประกอบและการแทนข้อมูล' },
  { id: 'distance', title: 'ระยะทางแบบยูคลิด' },
  { id: 'steps', title: 'สาธิตการจำแนกทีละขั้น' },
  { id: 'effect', title: 'ผลของการเปลี่ยนค่า k' },
  { id: 'lab', title: 'ทดลอง K-NN' },
  { id: 'practice', title: 'แบบฝึกหัด K-NN' },
] as const;
export type KnnSectionId = typeof knnSections[number]['id'];
export const bayesTopic = '3.4.2';
export const bayesSections = [
  { id: 'definition', title: 'Naïve Bayes คืออะไร' },
  { id: 'components', title: 'ข้อมูลฝึกและคลาสเป้าหมาย' },
  { id: 'prior', title: 'Prior Probability' },
  { id: 'likelihood', title: 'Likelihood' },
  { id: 'steps', title: 'สาธิตการทำนายทีละขั้น' },
  { id: 'lab', title: 'ทดลอง Naïve Bayes' },
  { id: 'practice', title: 'แบบฝึกหัด Naïve Bayes' },
] as const;
export type BayesSectionId = typeof bayesSections[number]['id'];
export const neuralTopic = '3.4.4';
export const neuralSections = [
  { id: 'definition', title: 'Neural Network คืออะไร' },
  { id: 'encoding', title: 'เข้ารหัสข้อมูลและคลาส' },
  { id: 'activation', title: 'น้ำหนัก ไบแอส และ Activation' },
  { id: 'training', title: 'การฝึกและการแพร่ย้อนกลับ' },
  { id: 'steps', title: 'สาธิตการทำนายทีละชั้น' },
  { id: 'evaluation', title: 'ประเมินผลและเลือกเกณฑ์' },
  { id: 'lab', title: 'ทดลอง Neural Network' },
  { id: 'practice', title: 'แบบฝึกหัด Neural Network' },
] as const;
export type NeuralSectionId = typeof neuralSections[number]['id'];
export const kmeansTopic = '4.4.1';
export const agglomerativeTopic = '4.4.2';
export const agglomerativeSections = [
  { id: 'definition', title: 'Agglomerative Clustering คืออะไร' },
  { id: 'principle', title: 'หลักการรวมกลุ่ม' },
  { id: 'distance', title: 'การสร้างตารางระยะทาง' },
  { id: 'linkage', title: 'เกณฑ์วัดระยะระหว่างกลุ่ม (Linkage)' },
  { id: 'video', title: 'วิดีโอ' },
  { id: 'lab', title: 'ขั้นตอนการทำงานและการทดลอง' },
  { id: 'practice', title: 'ฝึกคำนวณเอง' },
  { id: 'dendrogram', title: 'การสร้างเดนโดรแกรม' },
  { id: 'cut', title: 'การหาจำนวนกลุ่ม (K)' },
  { id: 'limitations', title: 'ข้อดีและข้อจำกัด' },
] as const;
export type AgglomerativeSectionId = typeof agglomerativeSections[number]['id'];
export const kmeansSections = [
  { id: 'definition', title: 'K-Means คืออะไร' },
  { id: 'principle', title: 'หลักการทำงานของ K-Means' },
  { id: 'steps', title: 'ขั้นตอนการทำงาน' },
  { id: 'video', title: 'วิดีโอ' },
  { id: 'lab', title: 'ทดลอง K-Means (Interactive)' },
  { id: 'practice', title: 'แบบฝึกหัด K-Means' },
  { id: 'applications', title: 'การประยุกต์ใช้งาน' },
  { id: 'limitations', title: 'ข้อดีและข้อจำกัด' },
] as const;
export type KMeansSectionId = typeof kmeansSections[number]['id'];

export type ChapterRoute = { page: 'lessons'; unit: number; topic: string; activity?: ActivityId; quizMode?: QuizMode; kmeansSection?: KMeansSectionId; agglomerativeSection?: AgglomerativeSectionId; decisionTreeSection?: DecisionTreeSectionId; knnSection?: KnnSectionId; bayesSection?: BayesSectionId; neuralSection?: NeuralSectionId };
export type Route = { page: Page; unit?: undefined } | ChapterRoute;

export function lessonTopics(index: number) {
  return units[index].topics.flatMap(topic => [topic, ...(topic.children ?? [])]);
}

export function routeFromPath(path: string): Route {
  const [page, unit, rawTopic, rawActivity, rawMode] = path.replace(/^\//, '').split('/');
  if (page === 'progress' || page === 'account' || page === 'quiz') return { page };
  if (page !== 'lessons') return { page: 'home' };
  const index = Number(unit) - 1;
  if (!Number.isInteger(index) || !units[index]) return { page };
  const topics = lessonTopics(index);
  if (index === classificationUnit && rawTopic === decisionTreeTopic) {
    const section = rawActivity === 'quiz' && rawMode === 'practice' ? 'practice' : rawActivity;
    const decisionTreeSection = decisionTreeSections.find(item => item.id === section)?.id ?? 'definition';
    return { page, unit: index, topic: decisionTreeTopic, decisionTreeSection };
  }
  if (index === classificationUnit && rawTopic === knnTopic) {
    const knnSection = knnSections.find(item => item.id === rawActivity)?.id ?? 'definition';
    return { page, unit: index, topic: knnTopic, knnSection };
  }
  if (index === classificationUnit && rawTopic === bayesTopic) {
    const bayesSection = bayesSections.find(item => item.id === rawActivity)?.id ?? 'definition';
    return { page, unit: index, topic: bayesTopic, bayesSection };
  }
  if (index === classificationUnit && rawTopic === neuralTopic) {
    const neuralSection = neuralSections.find(item => item.id === rawActivity)?.id ?? 'definition';
    return { page, unit: index, topic: neuralTopic, neuralSection };
  }
  const sectionPath = rawTopic === kmeansTopic && rawActivity === 'quiz' ? 'video'
    : rawTopic === kmeansTopic && rawActivity === 'lab' && rawMode === 'practice' ? 'practice'
    : rawActivity;
  const activity = activityIds.find(item => item === sectionPath);
  const isAgglomerative = index === clusteringUnit && rawTopic === agglomerativeTopic;
  const chosen = index === clusteringUnit && activity === 'lab' && !isAgglomerative
    ? kmeansTopic : rawTopic || (index === classificationUnit ? '3.4' : undefined);
  const topic = topics.find(item => item.number === chosen) ?? topics[0];
  const requestedSection = sectionPath === 'example' ? 'lab' : sectionPath;
  const kmeansSection = topic.number === kmeansTopic
    ? kmeansSections.find(item => item.id === requestedSection)?.id ?? 'definition'
    : undefined;
  const quizMode = activity === 'quiz' ? quizModes.find(item => item === rawMode) : undefined;
  const agglomerativeSection = isAgglomerative
    ? agglomerativeSections.find(item => item.id === rawActivity)?.id ?? 'definition'
    : undefined;
  return { page, unit: index, topic: topic.number, activity, quizMode, kmeansSection, agglomerativeSection };
}

export function url(page: Page, unit?: number, topic?: string, activity?: ActivityId, quizMode?: QuizMode) {
  if (page !== 'lessons' || unit === undefined) return `/${page}`;
  const base = `/lessons/${unit + 1}`;
  const selected = unit === clusteringUnit && activity === 'lab' && topic !== agglomerativeTopic
    ? kmeansTopic
    : topic ?? (activity ? units[unit].topics[0].number : undefined);
  const path = selected ? `${base}/${selected}` : base;
  if (!activity) return path;
  if (selected === kmeansTopic && activity === 'quiz') return `${path}/video`;
  return `${path}/${activity}${activity === 'quiz' && quizMode ? `/${quizMode}` : ''}`;
}

export function kmeansPath(section: KMeansSectionId = 'definition') {
  const base = url('lessons', clusteringUnit, kmeansTopic);
  return section === 'definition' ? base : `${base}/${section}`;
}

export function decisionTreePath(section: DecisionTreeSectionId = 'definition') {
  const base = url('lessons', classificationUnit, decisionTreeTopic);
  return section === 'definition' ? base : `${base}/${section}`;
}

export function knnPath(section: KnnSectionId = 'definition') {
  const base = url('lessons', classificationUnit, knnTopic);
  return section === 'definition' ? base : `${base}/${section}`;
}

export function bayesPath(section: BayesSectionId = 'definition') {
  const base = url('lessons', classificationUnit, bayesTopic);
  return section === 'definition' ? base : `${base}/${section}`;
}

export function neuralPath(section: NeuralSectionId = 'definition') {
  const base = url('lessons', classificationUnit, neuralTopic);
  return section === 'definition' ? base : `${base}/${section}`;
}

export function agglomerativePath(section: AgglomerativeSectionId = 'definition') {
  const base = url('lessons', clusteringUnit, agglomerativeTopic);
  return section === 'definition' ? base : `${base}/${section}`;
}
