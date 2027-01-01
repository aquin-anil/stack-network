import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHmac, timingSafeEqual } from 'node:crypto';

const __filename=fileURLToPath(import.meta.url);
const __dirname=path.dirname(__filename);
const app=express();
const PORT=Number(process.env.PORT)||3000;
const HOST='0.0.0.0';
const REPO='aquin-anil/stack-network';
const BRANCH=process.env.CONTENT_BRANCH||'redesign/minecraft-network-platform';
const ADMIN_PASSWORD=process.env.ADMIN_PASSWORD||'';
const SESSION_SECRET=process.env.SESSION_SECRET||'';
const GITHUB_TOKEN=process.env.GITHUB_TOKEN||'';
const SESSION_TTL=8*60*60*1000;
const attempts=new Map();

app.disable('x-powered-by');
app.use(express.json({limit:'200kb'}));
app.use((req,res,next)=>{res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','strict-origin-when-cross-origin');res.setHeader('X-Frame-Options','DENY');res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=()');next()});

const sign=value=>createHmac('sha256',SESSION_SECRET).update(value).digest('hex');
const safeEqual=(a,b)=>{const x=Buffer.from(String(a));const y=Buffer.from(String(b));return x.length===y.length&&timingSafeEqual(x,y)};
function sessionToken(exp){const payload=String(exp);return payload+'.'+sign(payload)}
function isAuthenticated(req){if(!SESSION_SECRET)return false;const token=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('stack_admin='))?.slice('stack_admin='.length);if(!token)return false;const [exp,signature]=token.split('.');return /^\d+$/.test(exp||'')&&Number(exp)>Date.now()&&safeEqual(signature||'',sign(exp))}
const requireAdmin=(req,res,next)=>isAuthenticated(req)?next():res.status(401).json({error:'Authentication required'});
const githubHeaders={'Accept':'application/vnd.github+json','Authorization':'Bearer '+GITHUB_TOKEN,'X-GitHub-Api-Version':'2022-11-28'};
async function githubFile(file){const response=await fetch('https://api.github.com/repos/'+REPO+'/contents/'+file+'?ref='+encodeURIComponent(BRANCH),{headers:githubHeaders});if(!response.ok)throw new Error('GitHub read failed ('+response.status+')');const data=await response.json();return{sha:data.sha,content:Buffer.from(data.content.replace(/\n/g,''),'base64').toString('utf8')}}
async function saveGithubFile(file,content,sha){const response=await fetch('https://api.github.com/repos/'+REPO+'/contents/'+file,{method:'PUT',headers:{...githubHeaders,'Content-Type':'application/json'},body:JSON.stringify({message:'Update '+file+' from Stack Network admin',content:Buffer.from(content,'utf8').toString('base64'),sha,branch:BRANCH})});if(!response.ok){const detail=await response.text();throw new Error('GitHub write failed ('+response.status+'): '+detail.slice(0,300))}return response.json()}

app.post('/api/admin/login',(req,res)=>{if(!ADMIN_PASSWORD||!SESSION_SECRET||!GITHUB_TOKEN)return res.status(503).json({error:'Admin is not configured. Set ADMIN_PASSWORD, SESSION_SECRET and GITHUB_TOKEN.'});const ip=req.ip;const state=attempts.get(ip)||{count:0,until:0};if(state.until>Date.now())return res.status(429).json({error:'Too many attempts. Try again later.'});if(!safeEqual(req.body?.password||'',ADMIN_PASSWORD)){state.count++;if(state.count>=6){state.count=0;state.until=Date.now()+10*60*1000}attempts.set(ip,state);return res.status(401).json({error:'Incorrect password.'})}attempts.delete(ip);const token=sessionToken(Date.now()+SESSION_TTL);res.cookie('stack_admin',token,{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'strict',path:'/',maxAge:SESSION_TTL});res.json({ok:true})});
app.post('/api/admin/logout',(req,res)=>{res.clearCookie('stack_admin',{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'strict',path:'/'});res.json({ok:true})});
app.get('/api/admin/me',requireAdmin,(req,res)=>res.json({authenticated:true,branch:BRANCH}));
app.get('/api/admin/content/:file',requireAdmin,async(req,res)=>{if(!['team.json','videos.json','products.json','news.json','site-config.json'].includes(req.params.file))return res.status(404).json({error:'Unknown content file.'});try{const file=await githubFile(req.params.file);res.json({content:file.content,sha:file.sha})}catch(error){res.status(502).json({error:error.message})}});
app.put('/api/admin/content/:file',requireAdmin,async(req,res)=>{if(!['team.json','videos.json','products.json','news.json','site-config.json'].includes(req.params.file))return res.status(404).json({error:'Unknown content file.'});if(typeof req.body?.content!=='string')return res.status(400).json({error:'Content must be a JSON string.'});try{const parsed=JSON.parse(req.body.content);if(req.params.file==='site-config.json'){if(!parsed||Array.isArray(parsed)||typeof parsed!=='object')return res.status(400).json({error:'Settings must be a JSON object.'})}else if(!Array.isArray(parsed))return res.status(400).json({error:'Content must be a JSON array.'});if(req.params.file==='products.json'&&parsed.some(x=>!x||typeof x.name!=='string'||typeof x.status!=='string'))return res.status(400).json({error:'Each product needs a name and status.'});if(req.params.file==='news.json'&&parsed.some(x=>!x||typeof x.title!=='string'))return res.status(400).json({error:'Each news item needs a title.'});if(req.params.file==='team.json'&&parsed.some(x=>!x||typeof x.name!=='string'||typeof x.role!=='string'))return res.status(400).json({error:'Each team member needs a name and role.'});if(req.params.file==='videos.json'&&parsed.some(x=>!(typeof x==='string'||(x&&typeof x.url==='string'))))return res.status(400).json({error:'Each video needs a URL.'});const current=await githubFile(req.params.file);const result=await saveGithubFile(req.params.file,JSON.stringify(parsed,null,2)+'\n',current.sha);res.json({ok:true,commit:result.commit?.sha||null})}catch(error){res.status(502).json({error:error.message})}});

const blockedPaths=new Set(['/server.js','/package.json','/package-lock.json','.env']);
app.use((req,res,next)=>{const p=req.path.toLowerCase();if(blockedPaths.has(p)||p.startsWith('/node_modules')||p.startsWith('/.'))return res.status(404).end();next()});
app.use(express.static(__dirname,{dotfiles:'ignore',index:['index.html']}));
app.get('/admin',(req,res)=>res.sendFile(path.join(__dirname,'admin.html')));
app.get('*',(req,res)=>res.sendFile(path.join(__dirname,'index.html')));
app.listen(PORT,HOST,()=>console.log('STACK NETWORK running at http://'+HOST+':'+PORT));
