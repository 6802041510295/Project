import { agglomerativePath, agglomerativeSections, agglomerativeTopic, bayesPath, bayesSections, bayesTopic, decisionTreePath, decisionTreeSections, decisionTreeTopic, kmeansPath, kmeansSections, kmeansTopic, knnPath, knnSections, knnTopic, lessonTopics, neuralPath, neuralSections, neuralTopic, units, url } from './model';
import type { ChapterRoute } from './model';

export const courseChapters = units.map((_, index) => lessonTopics(index).flatMap(topic => {
  if (topic.number === '3.5') return [
    { path: url('lessons', index, topic.number), title: topic.title },
    { path: url('lessons', index, topic.number, 'lab'), title: 'Model Evaluation · สาธิต' },
    { path: url('lessons', index, topic.number, 'quiz', 'practice'), title: 'Model Evaluation · แบบฝึกหัด' },
  ];
  if (topic.number === decisionTreeTopic) {
    return decisionTreeSections.map(section => ({ path: decisionTreePath(section.id), title: `Decision Tree · ${section.title}` }));
  }
  if (topic.number === knnTopic) return knnSections.map(section => ({ path: knnPath(section.id), title: `K-NN · ${section.title}` }));
  if (topic.number === bayesTopic) return bayesSections.map(section => ({ path: bayesPath(section.id), title: `Naïve Bayes · ${section.title}` }));
  if (topic.number === neuralTopic) return neuralSections.map(section => ({ path: neuralPath(section.id), title: `Neural Network · ${section.title}` }));
  if (topic.number === kmeansTopic) {
    return kmeansSections.map(section => ({ path: kmeansPath(section.id), title: `K-Means · ${section.title}` }));
  }
  if (topic.number === agglomerativeTopic) {
    return agglomerativeSections.map(section => ({ path: agglomerativePath(section.id), title: `Agglomerative · ${section.title}` }));
  }
  return [{ path: url('lessons', index, topic.number), title: topic.title }];
}));

const knownPaths = new Set(courseChapters.flat().map(chapter => chapter.path));

export function isCoursePath(path: string) {
  return knownPaths.has(path);
}

export function coursePath(route: ChapterRoute) {
  if (route.decisionTreeSection) return decisionTreePath(route.decisionTreeSection);
  if (route.knnSection) return knnPath(route.knnSection);
  if (route.bayesSection) return bayesPath(route.bayesSection);
  if (route.neuralSection) return neuralPath(route.neuralSection);
  if (route.kmeansSection) return kmeansPath(route.kmeansSection);
  if (route.agglomerativeSection) return agglomerativePath(route.agglomerativeSection);
  if (route.topic === '3.5' && (route.activity === 'lab' || route.quizMode === 'practice')) {
    return url('lessons', route.unit, route.topic, route.activity, route.quizMode);
  }
  return url('lessons', route.unit, route.topic);
}

export function unitProgress(index: number, history: readonly string[]) {
  const chapters = courseChapters[index];
  const titles = new Map(chapters.map(chapter => [chapter.path, chapter.title]));
  const opened = new Set(history.filter(path => titles.has(path)));
  const lastPath = [...opened].at(-1);
  return {
    count: opened.size,
    total: chapters.length,
    percent: Math.round(opened.size * 100 / chapters.length),
    last: lastPath ? { path: lastPath, title: titles.get(lastPath)! } : undefined,
  };
}
