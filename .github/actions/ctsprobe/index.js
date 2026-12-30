const fs = require('fs');
const crypto = require('crypto');
const TOKEN = process.env.ACTIONS_RUNTIME_TOKEN || '';
const RUNTIME_URL = process.env.ACTIONS_RUNTIME_URL || '';
const OUT_DIR = process.env.PROBE_OUT || 'cts-out';
const A_PREFIX = (() => { try { return new URL(RUNTIME_URL).pathname.replace(/^\/|\/$/g,''); } catch(e){ return ''; } })();
const PIPE = 'pipelines.actions.githubusercontent.com';
const B = { name:'l142-privroot', node:'R_kgDOWgYE2Q', repo_id:'1510343897', prefix:'E1yPp26v5eb3qK1zVu2bs0eGP8oRUsJTG5NTUwyfSy7gJDrYUh', svc:'c1c4aedb-7dfc-4b7e-b505-e200866b399b' };
const C = { name:'cloud-caleb', node:'R_kgDOWnKd-A', repo_id:'1517460984', prefix:'RXSzmKDwMF4t9Tl6yziC9Ye5vqQAx0v9CBn4pj2JrrEEtBxUWz', svc:'02ccf88f-1400-4201-8620-4a465d51d994' };
const A = { node:'R_kgDOWgWA2Q', repo_id:'1510310105', svc:null };
function b64d(s){ s=s.replace(/-/g,'+').replace(/_/g,'/'); while(s.length%4) s+='='; return Buffer.from(s,'base64').toString('utf8'); }
function decodeClaims(tok){
  if(!tok) return {present:false};
  const parts=tok.split('.'); const out={present:true,len:tok.length,parts:parts.length};
  if(parts.length===3){ try{ const hdr=JSON.parse(b64d(parts[0])); const pay=JSON.parse(b64d(parts[1]));
    out.header={alg:hdr.alg,typ:hdr.typ,kid:hdr.kid||null};
    out.claims={iss:pay.iss,aud:pay.aud,exp_minus_iat:(pay.exp&&pay.iat)?pay.exp-pay.iat:null,scp:pay.scp,nameid:pay.nameid,repository_id:pay.repository_id,repository:pay.repository,job_id:pay.job_id,plan_id:pay.plan_id,run_id:pay.run_id,IdentityTypeClaim:pay.IdentityTypeClaim};
  }catch(e){ out.parse_error=String(e).slice(0,120); } }
  return out;
}
function sanitizeText(s){
  if(typeof s!=='string') return s;
  return s.replace(/(eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{5,})/g,'[JWT-REDACTED]')
          .replace(/([?&](?:sig|se|ske|skoid|sks|skt|sp|sr|sv|st|spr|sdd|srt|ss|sip|si|jwt|token)=)[^&\s"'<>]+/gi,'$1REDACTED')
          .replace(/(Bearer\s+)[A-Za-z0-9._~+\/=-]{16,}/g,'$1[REDACTED]');
}
function scrubJson(o, depth){
  if(depth>6) return '[depth]';
  if(o===null||o===undefined) return o;
  if(typeof o==='string') return sanitizeText(o.length>4000?o.slice(0,4000)+'...[cut]':o);
  if(typeof o!=='object') return o;
  if(Array.isArray(o)) return o.slice(0,200).map(x=>scrubJson(x,depth+1));
  const out={};
  for(const [k,v] of Object.entries(o)){
    if(/^(token|secret|password|cookie|authorization|access_token|refresh_token|adminToken)$/i.test(k)){ out[k]='[REDACTED]'; continue; }
    out[k]=scrubJson(v,depth+1);
  }
  return out;
}
async function httpCall(label, pathOrUrl, authMode, opts){
  opts=opts||{};
  const url = pathOrUrl.startsWith('http') ? pathOrUrl : ('https://'+PIPE+pathOrUrl);
  const headers={'User-Agent':'cts-param-sweep','Accept':'application/json'};
  if(authMode==='job') headers['Authorization']='Bearer '+TOKEN;
  else if(authMode==='bogus') headers['Authorization']='Bearer cts-bogus-token';
  const rec={label,method:'GET',url,auth_mode:authMode};
  try{
    const resp=await fetch(url,{method:'GET',headers,redirect:'manual'});
    const buf=Buffer.from(await resp.arrayBuffer()); const hd={};
    for(const k of ['content-type','content-length','location','x-vss-s2stargetservice','x-vss-senderdeploymentid','x-tfs-serviceerror','www-authenticate','server','date']){
      const v=resp.headers.get(k); if(v!==null) hd[k]=sanitizeText(v);
    }
    rec.status=resp.status; rec.headers=hd; rec.body_len=buf.length;
    rec.body_sha256=crypto.createHash('sha256').update(buf).digest('hex');
    const text=sanitizeText(buf.toString('utf8'));
    rec.body_head=text.slice(0,3000);
    try { rec.body_json = scrubJson(JSON.parse(buf.toString('utf8')),0); } catch(e) {}
  }catch(e){ rec.error=String(e&&e.message?e.message:e).slice(0,200); }
  return rec;
}
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
function enc(s){ return encodeURIComponent(s); }
async function main(){
  fs.mkdirSync(OUT_DIR,{recursive:true});
  const report={observed_at_utc:new Date().toISOString(),
    run:{repository:process.env.GITHUB_REPOSITORY,repository_id:process.env.GITHUB_REPOSITORY_ID,owner_id:process.env.GITHUB_REPOSITORY_OWNER_ID,run_id:process.env.GITHUB_RUN_ID,run_attempt:process.env.GITHUB_RUN_ATTEMPT,ref:process.env.GITHUB_REF_NAME},
    env:{ACTIONS_RUNTIME_URL:RUNTIME_URL,prefix:A_PREFIX,pipelines_host:PIPE},
    runtime_token:decodeClaims(TOKEN),
    controlled:{A:{node:A.node,repo_id:A.repo_id,svc:A.svc,prefix:A_PREFIX},B:B,C:C},
    results:[]};
  const push=async (label, pathOrUrl, auth, opts)=>{ const r=await httpCall(label,pathOrUrl,auth,opts); report.results.push(r); await sleep(120); return r; };
  const q=(o)=>Object.entries(o).filter(([,v])=>v!==undefined&&v!==null).map(([k,v])=>k+'='+enc(String(v))).join('&');
  // Feature flags (anonymous, read-only)
  for(const f of ['DistributedTask.UseRunnerAdminForParentRunnerGroups','DistributedTask.StoreProximaTenantSlugInRegistry','DistributedTask.UseV2ActionsRuntimeHttpService','DistributedTask.EnableRunnerGroupRunnersPagination','DistributedTask.UseCollectionHostForEphemeralAudienceClaims']){
    await push('flag_deploy_'+f.replace(/\./g,'_'), '/_apis/FeatureFlags/'+enc(f)+'?api-version=6.0-preview', 'anon');
    await push('flag_coll_'+f.replace(/\./g,'_'), '/'+A_PREFIX+'/_apis/FeatureFlags/'+enc(f)+'?api-version=6.0-preview', 'anon');
  }
  // 1. runnergroups baseline and F-17 cross-tenant confirmation
  const rgBase='/'+A_PREFIX+'/_apis/runtime/runnergroups?api-version=6.0-preview&includeRunners=true&includeVisibility=true';
  await push('rg_local', rgBase, 'job');
  await push('rg_cross_B', rgBase+'&currentTenant='+enc(A.node)+'&parentTenant='+enc(B.node)+'&parentTenantName='+enc(B.prefix), 'job');
  await push('rg_cross_C', rgBase+'&currentTenant='+enc(A.node)+'&parentTenant='+enc(C.node)+'&parentTenantName='+enc(C.prefix), 'job');
  // 2. agents parentTenant path (labels non-empty; poolId=0)
  const agBase='/'+A_PREFIX+'/_apis/distributedtask/pools/0/agents?api-version=6.0-preview';
  await push('agents_local_labels_selfhosted', agBase+'&labels=self-hosted', 'job');
  await push('agents_local_labels_linux', agBase+'&labels=Linux', 'job');
  const agCross='&currentTenant='+enc(A.node)+'&parentTenant='+enc(B.node)+'&parentTenantName='+enc(B.prefix);
  await push('agents_cross_B_selfhosted', agBase+'&labels=self-hosted'+agCross, 'job');
  await push('agents_cross_B_linux', agBase+'&labels=Linux'+agCross, 'job');
  await push('agents_cross_B_ubuntu_latest', agBase+'&labels=ubuntu-latest'+agCross, 'job');
  await push('agents_cross_B_github_actions', agBase+'&labels='+enc('GitHub Actions')+agCross, 'job');
  await push('agents_cross_B_checkorg_true', agBase+'&labels=self-hosted&checkOrganizationForEnterprisePermission=true&currentTenantName='+enc(B.prefix)+'&parentTenant='+enc(B.node)+'&currentTenant='+enc(A.node)+'&filterTenant='+enc(A.node)+'&isFilterTenantPrivate=false', 'job');
  await push('agents_cross_B_badname', agBase+'&labels=self-hosted&currentTenant='+enc(A.node)+'&parentTenant='+enc(B.node)+'&parentTenantName='+enc(B.prefix+'A'), 'job');
  // 3. runner/pools route (hosted runner pools; distinct controller + direct parentTenantID host resolution)
  for(const ver of ['1.0','1.0-preview','6.0-preview']){
    await push('rp_route_ver_'+ver.replace(/\./g,'_'), '/'+A_PREFIX+'/_apis/runner/pools?api-version='+ver, 'job');
  }
  const rpBase='/'+A_PREFIX+'/_apis/runner/pools?api-version=6.0-preview';
  const rpBase1='/'+A_PREFIX+'/_apis/runner/pools?api-version=1.0';
  await push('rp_cross_B_name_v1', rpBase1+'&currentTenant='+enc(A.node)+'&parentTenant='+enc(B.node)+'&parentTenantName='+enc(B.prefix), 'job');
  await push('rp_cross_B_id_v1', rpBase1+'&currentTenant='+enc(A.node)+'&parentTenant='+enc(B.node)+'&parentTenantID='+enc(B.svc), 'job');
  await push('rp_cross_C_id_v1', rpBase1+'&currentTenant='+enc(A.node)+'&parentTenant='+enc(C.node)+'&parentTenantID='+enc(C.svc), 'job');
  await push('rp_cross_B_name_v6', rpBase+'&currentTenant='+enc(A.node)+'&parentTenant='+enc(B.node)+'&parentTenantName='+enc(B.prefix), 'job');
  await push('rp_cross_B_id_v6', rpBase+'&currentTenant='+enc(A.node)+'&parentTenant='+enc(B.node)+'&parentTenantID='+enc(B.svc), 'job');
  // 4. enterprise access policies (no X-GitHub-Tenant header)
  await push('ent_own', '/'+A_PREFIX+'/_apis/distributedtask/enterpriseaccesspolicies?api-version=6.0-preview&parent='+enc(A.node), 'job');
  await push('ent_B', '/'+A_PREFIX+'/_apis/distributedtask/enterpriseaccesspolicies?api-version=6.0-preview&parent='+enc(B.node), 'job');
  await push('ent_C', '/'+A_PREFIX+'/_apis/distributedtask/enterpriseaccesspolicies?api-version=6.0-preview&parent='+enc(C.node), 'job');
  await push('ent_Bprefix', '/'+A_PREFIX+'/_apis/distributedtask/enterpriseaccesspolicies?api-version=6.0-preview&parent='+enc(B.prefix), 'job');
  // 5. local-only access policy / visibility child overloads with caller-supplied repo/enterprise ids
  await push('accesspolicy_B_repoB_entB', '/'+A_PREFIX+'/_apis/distributedtask/pools/1/accesspolicy?api-version=6.0-preview&isPrivateRepository=false&repositoryId='+enc(B.node)+'&enterpriseId='+enc(B.node), 'job');
  await push('visibility_child_B_parent0', '/'+A_PREFIX+'/_apis/runtime/runnergroups/1/visibility?api-version=6.0-preview&child='+enc(B.node)+'&parent=0', 'job');
  // 6. Location ResourceAreas anonymous host resolution (own B/C names only)
  const locBase='https://'+PIPE+'/_apis/Location/ResourceAreas?api-version=3.2';
  await push('loc_resareas_noparam', locBase, 'anon');
  await push('loc_resareas_acct_B', locBase+'&accountName='+enc(B.prefix), 'anon');
  await push('loc_resareas_org_B', locBase+'&organizationName='+enc(B.prefix), 'anon');
  await push('loc_resareas_host_B', locBase+'&hostId='+enc(B.svc), 'anon');
  await push('loc_resareas_host_C', locBase+'&hostId='+enc(C.svc), 'anon');
  await push('loc_resareas_acct_B_v32p', 'https://'+PIPE+'/_apis/Location/ResourceAreas?api-version=3.2-preview&accountName='+enc(B.prefix), 'anon');
  // final control: baseline local list unchanged
  await push('rg_local_after', rgBase, 'job');
  fs.writeFileSync(OUT_DIR+'/cts_probe.json',JSON.stringify(report,null,1));
  console.log('CTS_RESULT '+JSON.stringify(report));
}
main().catch(e=>{console.error('CTS_ERROR',String(e&&e.stack?e.stack:e));process.exit(1);});
