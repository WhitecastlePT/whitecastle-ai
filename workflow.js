import {withPrompt,executable} from './execution.js';
import {gitSummary} from './workspace.js';
import {topicTerms} from './recall.js';
import {interactive} from './setup.js';

const permissions={
  brief:'Read local tasks, decisions and the latest handoff',
  recall:'Search local decisions, tasks and session history',
  git:'Run local Git status in the trusted project root'
};
const usage='Use wcai workflow preview|run <brief|git|recall> ... [--topic "terms"]';

export async function workflow([action,...steps],{project,showBrief,findTopic}){
  const topic=steps.at(-2)==='--topic'?steps.splice(-2)[1]:undefined;
  if(!['preview','run'].includes(action) || !steps.length || new Set(steps).size!==steps.length ||
     steps.some(step=>!Object.hasOwn(permissions,step)) || steps.includes('recall')!==(topic!==undefined))
    throw Error(usage);
  if(topic!==undefined){
    if(topic.startsWith('-') || /[\r\n\t\u2028\u2029]/.test(topic))throw Error(usage);
    topicTerms(topic);
  }
  if(action==='run' && (!interactive() || !process.stderr.isTTY))throw Error('Workflow execution requires an interactive terminal.');
  const plan=steps.map((step,i)=> (i+1)+'. '+step+' | '+permissions[step]+
    (step==='recall'?' | '+JSON.stringify(topic):''));
  console.log('Local workflow | Project: '+project.id+'\n'+plan.join('\n'));
  if(action==='preview')return;

  // Collect every grant before exposing any project data or running a tool.
  const approved=await withPrompt(async ask=>{
    for(const step of steps){
      if(!/^(yes|y)$/i.test(await ask('Allow '+step+' once for '+project.id+'? [y/N] ')??''))return false;
    }
    return true;
  });
  if(!approved)throw Error('Workflow cancelled. No steps ran.');
  for(const step of steps){
    console.log('Running '+step+' | '+project.id);
    if(step==='brief')showBrief([project.id]);
    else if(step==='recall')await findTopic(['--project',project.id,topic]);
    else if(step==='git'){
      const state=gitSummary(project.root,executable('git'));
      if(!/^Git: (clean|staged )/.test(state))throw Error(state+'. Workflow stopped.');
      console.log(state);
    }
  }
}
