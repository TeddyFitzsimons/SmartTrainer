import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';

type Level = 'primary' | 'secondary';
type Group = {id:string; name:string; region:string};
type Exercise = {name:string; primary:string[]; secondary:string[]};
const sections: Record<string, [string,string][]> = {
  'Chest & shoulders': [['upper-chest','Upper chest'],['chest','Mid / lower chest'],['front-delt','Anterior deltoid'],['side-delt','Lateral deltoid'],['rear-delt','Posterior deltoid'],['cuff','Rotator cuff'],['serratus','Serratus anterior']],
  'Back & neck': [['lats','Latissimus dorsi'],['upper-traps','Upper trapezius'],['mid-traps','Middle trapezius'],['lower-traps','Lower trapezius'],['rhomboids','Rhomboids'],['erectors','Spinal erectors'],['deep-back','Deep back'],['neck','Neck']],
  'Arms & grip': [['biceps','Biceps brachii'],['brachialis','Brachialis'],['triceps','Triceps brachii'],['forearm-flex','Forearm flexors'],['forearm-ext','Forearm extensors'],['forearm-other','Other forearm / grip']],
  'Core': [['abs','Rectus abdominis'],['obliques','Obliques'],['deep-core','Deep abdominals']],
  'Hips & upper legs': [['glutes','Gluteus maximus'],['abductors','Hip abductors'],['adductors','Hip adductors'],['hip-flexors','Hip flexors'],['hip-rotators','Deep hip rotators'],['quads','Quadriceps'],['hamstrings','Hamstrings']],
  'Lower legs': [['gastrocnemius','Gastrocnemius'],['soleus','Soleus'],['tibialis','Tibialis anterior'],['lower-leg','Other lower-leg muscles']]
};
const groups:Group[]=Object.entries(sections).flatMap(([region,items])=>items.map(([id,name])=>({id,name,region})));
const groupNames=new Map(groups.map(g=>[g.id,g.name]));
const exercises:Exercise[]=[
{name:'Barbell bench press',primary:['chest','upper-chest'],secondary:['front-delt','triceps']},
{name:'Incline dumbbell press',primary:['upper-chest'],secondary:['chest','front-delt','triceps']},
{name:'Cable fly',primary:['chest','upper-chest'],secondary:['front-delt']},
{name:'Overhead press',primary:['front-delt','side-delt'],secondary:['triceps','upper-traps','serratus','upper-chest']},
{name:'Lateral raise',primary:['side-delt'],secondary:['upper-traps','cuff']},
{name:'Reverse fly',primary:['rear-delt'],secondary:['rhomboids','mid-traps','cuff']},
{name:'Pull-up',primary:['lats'],secondary:['biceps','brachialis','rhomboids','lower-traps','forearm-other']},
{name:'Bent-over barbell row',primary:['lats','rhomboids','mid-traps'],secondary:['rear-delt','biceps','brachialis','erectors','forearm-flex']},
{name:'Face pull',primary:['rear-delt','cuff'],secondary:['mid-traps','rhomboids']},
{name:'Dumbbell shrug',primary:['upper-traps'],secondary:['neck','forearm-flex']},
{name:'Barbell curl',primary:['biceps'],secondary:['brachialis','forearm-other']},
{name:'Hammer curl',primary:['brachialis','forearm-other'],secondary:['biceps']},
{name:'Triceps pushdown',primary:['triceps'],secondary:[]},
{name:'Wrist curl',primary:['forearm-flex'],secondary:[]},
{name:'Reverse wrist curl',primary:['forearm-ext'],secondary:[]},
{name:'Barbell back squat',primary:['quads','glutes','adductors'],secondary:['erectors','abs','obliques','abductors']},
{name:'Romanian deadlift',primary:['hamstrings','glutes'],secondary:['erectors','adductors','forearm-flex','deep-core']},
{name:'Conventional deadlift',primary:['glutes','hamstrings','quads'],secondary:['erectors','upper-traps','lats','forearm-flex','adductors']},
{name:'Leg extension',primary:['quads'],secondary:[]},
{name:'Seated leg curl',primary:['hamstrings'],secondary:['gastrocnemius']},
{name:'Hip thrust',primary:['glutes'],secondary:['hamstrings','adductors']},
{name:'Hip abduction machine',primary:['abductors'],secondary:[]},
{name:'Hip adduction machine',primary:['adductors'],secondary:[]},
{name:'Standing calf raise',primary:['gastrocnemius','soleus'],secondary:[]},
{name:'Seated calf raise',primary:['soleus'],secondary:['gastrocnemius']},
{name:'Tibialis raise',primary:['tibialis'],secondary:[]},
{name:'Crunch',primary:['abs'],secondary:['obliques']},
{name:'Side plank',primary:['obliques','deep-core'],secondary:['abductors','side-delt','deep-back']},
{name:'Hanging knee raise',primary:['hip-flexors','abs'],secondary:['obliques','forearm-flex']},
{name:'Back extension',primary:['erectors','glutes'],secondary:['hamstrings','deep-back']},
{name:'Farmer’s carry',primary:['forearm-flex','upper-traps'],secondary:['abs','obliques','deep-core','erectors']}
];
const el=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const stage=el('stage'), select=el<HTMLSelectElement>('exercise'), search=el<HTMLInputElement>('search');
const active=new Map<string,Level>(), individual=new Set<string>();
let detailGroup:string|null=null, isolate=false;
type Part = {mesh:THREE.Mesh; id:string; label:string; group:string|null; kind:string; side:string};
const parts:Part[]=[];
const byObject=new Map<THREE.Object3D,Part>();
// More granular workout group taxonomy, derived from named anatomy rather than spatial guesses.
function classify(label:string,source:string):string|null {
 const s=label.toLowerCase();
 if(/tendon|retinacul|tract|linea alba/.test(s))return null;
 if(/pectoralis/.test(s))return /clavicular/.test(s)?'upper-chest':'chest';
 if(/serratus anterior/.test(s))return 'serratus';
 if(/deltoid/.test(s))return /clavicular|anterior/.test(s)?'front-delt':/spinal|posterior|scapular/.test(s)?'rear-delt':'side-delt';
 if(/supraspinatus|infraspinatus|teres minor|subscapularis/.test(s))return 'cuff';
 if(/trapezius/.test(s))return /descending|upper/.test(s)?'upper-traps':/ascending|lower/.test(s)?'lower-traps':'mid-traps';
 if(/rhomboid/.test(s))return 'rhomboids';
 if(/latissimus|teres major/.test(s))return 'lats';
 if(/iliocostalis|longissimus|spinalis/.test(s)&&!/interspinalis/.test(s))return 'erectors';
 if(/multifidus|rotatores|interspinal|intertransvers|quadratus lumborum|serratus posterior/.test(s))return 'deep-back';
 if(/levator scapulae/.test(s))return 'upper-traps';
 if(/biceps brachii/.test(s))return 'biceps';
 if(/brachialis muscle|coracobrachialis/.test(s))return 'brachialis';
 if(/triceps brachii|anconeus/.test(s))return 'triceps';
 if(/rectus abdominis|pyramidalis/.test(s))return 'abs';
 if(/oblique.*abdom|abdom.*oblique/.test(s))return 'obliques';
 if(/transversus abdominis/.test(s))return 'deep-core';
 if(/gluteus maximus/.test(s))return 'glutes';
 if(/gluteus medius|gluteus minimus|tensor fasciae/.test(s))return 'abductors';
 if(/adductor|gracilis|pectineus|obturator externus/.test(s)&&source==='adductors')return 'adductors';
 if(/psoas|iliacus|sartorius/.test(s))return 'hip-flexors';
 if(/piriformis|gemellus|obturator internus|quadratus femoris/.test(s))return 'hip-rotators';
 if(/rectus femoris|vastus/.test(s))return 'quads';
 if(/biceps femoris|semitendinosus|semimembranosus/.test(s))return 'hamstrings';
 if(/gastrocnemius/.test(s))return 'gastrocnemius';
 if(/soleus/.test(s))return 'soleus';
 if(/tibialis anterior/.test(s))return 'tibialis';
 if(source==='forearms')return /flexor|palmaris/.test(s)?'forearm-flex':/extensor/.test(s)?'forearm-ext':'forearm-other';
 const fallback:Record<string,string>={'chest':'chest','shoulders':'side-delt','lats':'lats','traps':'upper-traps','middle back':'mid-traps','lower back':'deep-back','neck':'neck','biceps':'biceps','triceps':'triceps','abdominals':'deep-core','glutes':'glutes','abductors':'abductors','adductors':'adductors','quadriceps':'quads','hamstrings':'hamstrings','calves':'lower-leg'};
 return fallback[source]??null;
}
let renderer:THREE.WebGLRenderer, controls:OrbitControls, camera:THREE.PerspectiveCamera, scene:THREE.Scene;
let model:THREE.Group|null=null; let frontSign=1;
const materials={base:new THREE.MeshStandardMaterial({color:0x85838a,roughness:.77,metalness:.02}),bone:new THREE.MeshStandardMaterial({color:0xbdb7ad,roughness:.88}),other:new THREE.MeshStandardMaterial({color:0x676971,roughness:.8}),primary:new THREE.MeshStandardMaterial({color:0xff2837,emissive:0xff192c,emissiveIntensity:.55,roughness:.52}),secondary:new THREE.MeshStandardMaterial({color:0xf19c92,emissive:0xff544b,emissiveIntensity:.12,roughness:.65})};
function level(p:Part):Level|undefined {return individual.has(p.id)?'primary':p.group?active.get(p.group):undefined;}
function paint(){for(const p of parts){const l=level(p);p.mesh.material=l?materials[l]:p.kind==='bone'?materials.bone:p.group?materials.base:materials.other;p.mesh.visible=!isolate||(!active.size&&!individual.size)||!!l||p.kind==='bone';}}
function titleFor(id:string){return groupNames.get(id)??id;}
function update(){paint();el('count').textContent=`${active.size} groups · ${individual.size} individual`;renderGroups();renderParts();}
function setCustom(){select.value='';el('exerciseInfo').textContent='Custom muscle selection · click additional muscles to combine.';}
function toggle(id:string){setCustom();detailGroup=id;if(active.has(id))active.delete(id);else active.set(id,'primary');update();}
function renderGroups(){const root=el('groups');root.replaceChildren();const q=search.value.toLowerCase().trim();for(const [region,items] of Object.entries(sections)){const matches=items.filter(([id,name])=>!q||`${name} ${region} ${id}`.toLowerCase().includes(q)||parts.some(p=>p.group===id&&p.label.toLowerCase().includes(q)));if(!matches.length)continue;const box=document.createElement('div');box.className='category';const h=document.createElement('h3');h.textContent=region;box.append(h);const grid=document.createElement('div');grid.className='groupGrid';for(const [id,name] of matches){const b=document.createElement('button');b.className='groupButton';b.setAttribute('aria-pressed',String(active.has(id)));b.dataset.level=active.get(id)??'';const check=document.createElement('span');check.className='check';check.textContent='✓';const label=document.createElement('span');label.textContent=name;b.append(check,label);b.onclick=()=>toggle(id);grid.append(b);}box.append(grid);root.append(box);}if(!root.children.length){root.textContent='No matching muscle groups.';}}
function renderParts(){const root=el('parts');root.replaceChildren();el('detailTitle').textContent=detailGroup?titleFor(detailGroup):'Individual muscles';const q=search.value.toLowerCase().trim();const found=new Map<string,Part>();for(const p of parts){if(p.kind==='bone'||(detailGroup&&p.group!==detailGroup)||(!detailGroup&&!q)|| (q&&!detailGroup&&!p.label.toLowerCase().includes(q)))continue;found.set(p.id,p);}for(const p of [...found.values()].sort((a,b)=>a.label.localeCompare(b.label))){const b=document.createElement('button');b.className='part';b.setAttribute('aria-pressed',String(individual.has(p.id)));const a=document.createElement('span');a.textContent=p.label;const badge=document.createElement('span');badge.textContent=individual.has(p.id)?'Selected':'Select';b.append(a,badge);b.onclick=()=>{setCustom();if(individual.has(p.id))individual.delete(p.id);else individual.add(p.id);update();};root.append(b);}if(!root.children.length){const p=document.createElement('div');p.className='empty';p.textContent=detailGroup?'No matching mesh loaded for this group yet.':'Choose a group or search by anatomical name.';root.append(p);}}
for(const [i,e] of exercises.entries()){const o=document.createElement('option');o.value=String(i);o.textContent=e.name;select.append(o);}
select.onchange=()=>{active.clear();individual.clear();detailGroup=null;const e=select.value===''?null:exercises[Number(select.value)];if(e){for(const g of e.secondary)active.set(g,'secondary');for(const g of e.primary)active.set(g,'primary');el('exerciseInfo').textContent=`Primary: ${e.primary.map(titleFor).join(', ')}. ${e.secondary.length?'Secondary: '+e.secondary.map(titleFor).join(', ')+'.':''}`;}else el('exerciseInfo').textContent='Select an exercise or click multiple muscle groups below.';update();};
// Journal integration: aggregate primary groups override secondary groups, even before model load.
function journalFocus(d:{name:string;primary:string[];secondary:string[]}){active.clear();individual.clear();detailGroup=null;select.value='';for(const g of d.secondary)if(groupNames.has(g))active.set(g,'secondary');for(const g of d.primary)if(groupNames.has(g))active.set(g,'primary');el('exerciseInfo').textContent=d.name+' · Primary: '+d.primary.map(titleFor).join(', ')+(d.secondary.length?' · Secondary: '+d.secondary.map(titleFor).join(', '):'');update();}
window.addEventListener('smarttrainer:focus',e=>journalFocus((e as CustomEvent).detail));
const pending=(window as Window & {__smarttrainerFocus?:{name:string;primary:string[];secondary:string[]}}).__smarttrainerFocus;if(pending)journalFocus(pending);
search.oninput=()=>{detailGroup=null;renderGroups();renderParts();};el('clear').onclick=()=>{active.clear();individual.clear();detailGroup=null;select.value='';el('exerciseInfo').textContent='Select an exercise or click multiple muscle groups below.';update();};el('all').onclick=()=>{setCustom();for(const g of groups)active.set(g.id,'primary');update();};
el('isolate').onclick=()=>{isolate=!isolate;el('isolate').setAttribute('aria-pressed',String(isolate));paint();};
function view(v:string){if(!camera||!controls)return;const d=v==='reset'?4.25:Math.max(2.5,camera.position.distanceTo(controls.target));const t=v==='reset'?new THREE.Vector3(0,.99,0):controls.target.clone();controls.target.copy(t);const angle=v==='side'?Math.PI/2:v==='back'?Math.PI:0;camera.position.copy(t).add(new THREE.Vector3(Math.sin(angle)*d,0,Math.cos(angle)*d*frontSign));controls.update();for(const b of document.querySelectorAll<HTMLButtonElement>('[data-view]'))b.classList.toggle('active',b.dataset.view===v);}
for(const b of document.querySelectorAll<HTMLButtonElement>('[data-view]'))b.onclick=()=>view(b.dataset.view!);
el('spin').onclick=()=>{if(!controls)return;controls.autoRotate=!controls.autoRotate;el('spin').setAttribute('aria-pressed',String(controls.autoRotate));};
function failure(message:string){const loading=el('loading');loading.hidden=false;loading.replaceChildren();const h=document.createElement('strong');h.textContent='Load the anatomical model';const p=document.createElement('small');p.textContent=message;const button=document.createElement('button');button.textContent='Choose anatomy.glb';button.onclick=()=>el<HTMLInputElement>('modelFile').click();const a=document.createElement('a');a.href='https://raw.githubusercontent.com/tiralonghipol/free-muscles/main/public/anatomy.glb';a.target='_blank';a.rel='noopener';a.className='modelLink';a.textContent='Download the anatomical model (.glb)';loading.append(h,p,button,a);el('meshCount').textContent='Waiting for model';}
async function start(){
 try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});}catch{failure('WebGL is unavailable. Try Chrome, Safari, or Firefox with hardware acceleration enabled.');return;}
 renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));renderer.setClearColor(0x000000,0);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.2;stage.append(renderer.domElement);
 scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(34,1,.01,50);camera.position.set(0,.99,4.25);controls=new OrbitControls(camera,renderer.domElement);controls.target.set(0,.99,0);controls.enableDamping=true;controls.dampingFactor=.08;controls.minDistance=.28;controls.maxDistance=8;controls.autoRotateSpeed=1.3;controls.update();
 scene.add(new THREE.HemisphereLight(0xe0e8ff,0x626270,2.1));const key=new THREE.DirectionalLight(0xfff0e9,3);key.position.set(3,5,4);scene.add(key);const fill=new THREE.DirectionalLight(0xa7c5ff,1.8);fill.position.set(-3,2,-4);scene.add(fill);
 const ring=new THREE.Mesh(new THREE.RingGeometry(.47,.475,100),new THREE.MeshBasicMaterial({color:0x747780,transparent:true,opacity:.5,side:THREE.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.y=-.018;scene.add(ring);
 const resize=()=>{const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();};new ResizeObserver(resize).observe(stage);resize();renderer.setAnimationLoop(()=>{controls.update();renderer.render(scene,camera);});
 const ray=new THREE.Raycaster(),mouse=new THREE.Vector2();let down=[0,0];function pick(e:PointerEvent){const r=renderer.domElement.getBoundingClientRect();mouse.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(mouse,camera);const hit=ray.intersectObjects(parts.filter(p=>p.mesh.visible).map(p=>p.mesh),false)[0];return hit?byObject.get(hit.object):undefined;}
 renderer.domElement.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY];});renderer.domElement.addEventListener('pointerup',e=>{if(Math.hypot(e.clientX-down[0],e.clientY-down[1])>6)return;const p=pick(e);if(p?.group)toggle(p.group);});let last=0;renderer.domElement.addEventListener('pointermove',e=>{if(e.buttons||performance.now()-last<70)return;last=performance.now();const p=pick(e);const h=el('hoverLabel');h.hidden=!p;if(p)h.textContent=p.label+(p.group?' · '+titleFor(p.group):'');renderer.domElement.style.cursor=p?.group?'pointer':'grab';});renderer.domElement.addEventListener('pointerleave',()=>{el('hoverLabel').hidden=true;});
 const draco=new DRACOLoader();draco.setDecoderPath('./draco/');const loader=new GLTFLoader();loader.setDRACOLoader(draco);
 const picker=el<HTMLInputElement>('modelFile');
 function install(loaded: Awaited<ReturnType<GLTFLoader['loadAsync']>>){
 if(model){scene.remove(model);parts.length=0;byObject.clear();}
 const source=loaded.scene;source.updateMatrixWorld(true);const box=new THREE.Box3().setFromObject(source),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());const scale=2/size.y;model=new THREE.Group();source.position.set(-center.x*scale,-box.min.y*scale,-center.z*scale);source.scale.setScalar(scale);model.add(source);scene.add(model);model.updateMatrixWorld(true);
 source.traverse(o=>{if(!(o instanceof THREE.Mesh))return;const data=o.userData;const label=String(data.label??o.name??'Anatomical structure');const kind=String(data.kind??'other');const group=kind==='muscle'?classify(label,String(data.group??'')):null;const id=label.toLowerCase();const p:Part={mesh:o,id,label,kind,group,side:String(data.side??'')};parts.push(p);byObject.set(o,p);});
 // Establish the front from pectoral vs spinal landmarks, independent of the source coordinate convention.
 const centroid=(g:string)=>{const ps=parts.filter(p=>p.group===g);return ps.length?ps.reduce((s,p)=>s+new THREE.Box3().setFromObject(p.mesh).getCenter(new THREE.Vector3()).z,0)/ps.length:0;};frontSign=centroid('chest')>=centroid('erectors')?1:-1;
 el('loading').hidden=true;el('meshCount').textContent=`${parts.filter(p=>p.kind==='muscle').length} muscle meshes · ${groups.length} training groups`;view('reset');update();
 }
 picker.addEventListener('change',async()=>{const file=picker.files?.[0];if(!file)return;try{const buffer=await file.arrayBuffer();const modelData=await loader.parseAsync(buffer,'');install(modelData);}catch(e){console.error(e);failure('Could not decode this model. Select the original anatomy.glb and verify the Draco decoder is available.');}finally{picker.value='';}});
 try{const loaded=await loader.loadAsync('./anatomy.glb',e=>{if(e.total)el('loadDetail').textContent=`Loading anatomy · ${Math.round(e.loaded/e.total*100)}%`;});install(loaded);}catch(e){console.warn(e);failure('The local anatomy file is missing or could not be decoded. Download the model, then choose the file below.');}

}
update();start().catch(e=>{console.error(e);failure('An unexpected rendering error occurred. Try another browser or the local development project.');});
