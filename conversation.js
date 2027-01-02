import {withPrompt} from './execution.js';
import {blockedContext} from './redaction.js';

const fold=text=>text.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();

export async function conversation({projects,current,person,pick,showBrief,findTopic}){
  const pt=/^pt\b/i.test(person.language);
  const help=pt?
    'Local | /projects · /use ID · /all · /brief · /git · /find tema · /chat · /exit\nExemplo: Que decisões tomámos sobre autenticação?':
    'Local | /projects · /use ID · /all · /brief · /git · /find topic · /chat · /exit\nExample: What did we decide about authentication?';
  let project=current;
  return withPrompt(async ask=>{
    console.error(help);
    while(true){
      const line=await ask('wcai ['+(project?.id??(pt?'todos':'all'))+'] > ');
      if(!line || /^(\/exit|sair|quit|exit)$/i.test(line))return;
      try{
        if(line.length>512 || blockedContext(line))throw Error('Use a short, non-sensitive topic.');
        const query=fold(line).replace(/[?!]+$/,'').trim();
        if(/^wcai(?:\.cmd)?\s+workflow(?:\s|$)/.test(query)){
          console.error(pt?
            'Use /exit e execute o comando wcai workflow no PowerShell ou no terminal. Aqui, /brief mostra o resumo e /git acrescenta o estado do Git.':
            'Use /exit and run wcai workflow in your shell. Here, /brief shows the summary and /git adds Git status.');
          continue;
        }
        if(query==='/help'){console.error(help);continue;}
        if(query==='/projects' || /^(quais (sao )?os (meus )?projetos|list projects)$/.test(query)){
          console.log(projects.map(p=>p.id).join(', ') || 'No registered projects.');
          continue;
        }
        if(query==='/all'){project=undefined;continue;}
        const select=query.match(/^(?:\/use|(?:vamos )?(?:continuar|retomar)(?: o projeto)?|resume(?: project)?) ([a-z][a-z0-9-]{0,39})$/);
        if(select){
          project=pick(select[1]);
          showBrief([project.id]);
          continue;
        }
        if(query==='/chat'){
          if(!project && current)throw Error('Use /use ID to choose the chat workspace.');
          if(['ollama','openai-compatible'].includes(person.provider)){
            console.error(person.provider+(pt?' | O histórico local fica de fora.':' | Local dialogue is excluded.'));
            return {project};
          }
          const root=project?.root??process.cwd();
          if(blockedContext(root) || /[\r\n]/.test(root))throw Error('Unsafe workspace path.');
          console.error((pt?'Conversa externa':'External chat')+' | '+(person.provider??'none')+' | '+root);
          console.error(pt?'O fornecedor pode aceder à pasta. O histórico local fica de fora.':
            'The provider can access this directory. Local dialogue is excluded.');
          return {project};
        }
        if(query==='/git' || /^(que projetos tem alteracoes( por concluir)?|which projects have changes)$/.test(query)){
          const ok=await ask(pt?'Incluir Git de pastas de confiança no resumo local? [s/N] ':'Include Git from trusted folders in the local brief? [y/N] ');
          if(ok==null)return;
          const args=project?[project.id]:[];
          if(/^(s|sim|y|yes)$/i.test(ok))args.push('--git');
          showBrief(args);
          continue;
        }
        if(query==='/brief' || /^(o que (?:e que )?(tenho|ficou) (pendente|por fazer)|onde ficamos|resumo|what is pending|what do i have pending|what did we leave open|where did we stop)\b/.test(query)){
          showBrief(project?[project.id]:[]);
          continue;
        }
        if(line.startsWith('/') && !line.startsWith('/find ')){console.error(help);continue;}
        const topic=line.replace(/^\/find\s+/,'').replace(/[?!]+$/,'');
        const prefix=!line.startsWith('/') && fold(topic).match(/^.*?\b(?:sobre|relativamente a|about|regarding)\s+(?:(?:a|o|the)\s+)?/);
        const terms=prefix?topic.split(/\s+/).slice(prefix[0].trim().split(/\s+/).length).join(' '):topic;
        await findTopic(project?['--project',project.id,terms]:['--all',terms]);
      }catch(error){console.error(error.message);}
    }
  });
}
