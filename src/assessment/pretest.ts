import { demoRequest } from '../demo';
import { useEffect, useState } from 'react';
import type { ChapterRoute } from '../model';

export function pretest(route: ChapterRoute) {
  if (route.decisionTreeSection) return { api: 'decision-tree', path: '/quiz/pre/3/3.4.1' };
  if (route.knnSection) return { api: 'knn', path: '/quiz/pre/3/3.4.3' };
  if (route.bayesSection) return { api: 'naive-bayes', path: '/quiz/pre/3/3.4.2' };
  if (route.neuralSection) return { api: 'neural-network', path: '/quiz/pre/3/3.4.4' };
  const unit = route.unit + 1;
  if (unit !== 4) return undefined;
  if (route.kmeansSection) return {api: 'kmeans', path: '/quiz/pre/4/4.4.1'};
  if (route.agglomerativeSection) return {api: 'agglomerative', path: '/quiz/pre/4/4.4.2'};
  return {api: 'clustering', path: '/quiz/pre/4/clustering'};
}

export function posttest(route: ChapterRoute) {
  const before = pretest(route);
  return before && { api: before.api, path: before.path.replace('/pre/', '/post/') };
}

export function usePretest(api?: string, learner?: string, mode: 'pre' | 'post' = 'pre') {
  const [attempt, retry] = useState(0);
  const key = JSON.stringify([api, learner, attempt, mode]);
  const [check, setCheck] = useState<{key: string; status: 'done' | 'required' | 'error'}>();
  useEffect(() => {
    if (!api || !learner) { setCheck(undefined); return; }
    const controller = new AbortController();
    demoRequest('/api/assessment/'+api+'/'+mode, {signal: controller.signal, cache:'no-store'})
      .then(async response => {
        if (!response.ok) throw Error();
        const data = await response.json();
        if (!controller.signal.aborted) setCheck({key, status: data.result ? 'done' : 'required'});
      }).catch(() => { if (!controller.signal.aborted) setCheck({key, status:'error'}); });
    return () => controller.abort();
  }, [api, learner, key, mode]);
  return {status: !api || !learner ? 'done' : check?.key === key ? check.status : 'loading', retry: () => retry(n => n+1)};
}
