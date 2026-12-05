export function targetRoute(path,search,target,equivalents={}){
  const query=new URLSearchParams(search);
  query.delete('all');
  if(!target){
    query.delete('lesson');
    query.delete('language');
    query.delete('mode');
    query.delete('topic');
    query.set('all','1');
    return '/courses?'+query;
  }
  query.set('language',target);
  if(path==='/courses' && query.has('lesson') && equivalents[target]){
    query.set('lesson',equivalents[target]);
  }else query.delete('lesson');
  const route=['/studio','/practice','/dashboard','/plans'].includes(path)?path:'/courses';
  return route+'?'+query;
}
