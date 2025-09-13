{\rtf1\ansi\ansicpg1252\cocoartf2822
\cocoatextscaling0\cocoaplatform0{\fonttbl\f0\fswiss\fcharset0 Helvetica;}
{\colortbl;\red255\green255\blue255;}
{\*\expandedcolortbl;;}
\paperw11900\paperh16840\margl1440\margr1440\vieww11520\viewh8400\viewkind0
\pard\tx720\tx1440\tx2160\tx2880\tx3600\tx4320\tx5040\tx5760\tx6480\tx7200\tx7920\tx8640\pardirnatural\partightenfactor0

\f0\fs24 \cf0 // Basic WebAR app logic for A-Frame + AR.js\
let tools = [];\
let currentTool = null;\
let preData = null;\
\
async function loadTools() \{\
  const res = await fetch('tools.json');\
  tools = await res.json();\
\}\
function findToolByMarkerId(markerId) \{\
  // map marker id to tool id; for demo we map 'marker-mirror' -> 'mirror'\
  if (markerId.includes('mirror')) return tools.find(t => t.id === 'mirror');\
  if (markerId.includes('probe')) return tools.find(t => t.id === 'probe');\
  return null;\
\}\
\
// create CFSS questions (short version 5 items for demo)\
const cfssItems = [\
  "How nervous are you about the dentist?",\
  "How afraid are you of needles?",\
  "How afraid are you of the dentist's drill?",\
  "How afraid are you of strangers touching your mouth?",\
  "How afraid are you of going to the dental clinic?"\
];\
\
function buildCfss(containerId, formNamePrefix = '') \{\
  const container = document.getElementById(containerId);\
  container.innerHTML = '';\
  cfssItems.forEach((q,i) => \{\
    const label = document.createElement('label');\
    label.innerHTML = `$\{q\}<br><select name="$\{formNamePrefix\}q$\{i\}" required>\
      <option value="">--select--</option>\
      <option value="1">Not afraid</option>\
      <option value="2">A little</option>\
      <option value="3">Some</option>\
      <option value="4">A lot</option>\
      <option value="5">Very afraid</option>\
    </select>`;\
    container.appendChild(label);\
  \});\
\}\
\
// show/hide modals & panels\
function show(el) \{ el.classList.remove('hidden'); \}\
function hide(el) \{ el.classList.add('hidden'); \}\
\
document.addEventListener('DOMContentLoaded', async () => \{\
  await loadTools();\
  buildCfss('cfssQuestions');\
  buildCfss('postCfssQuestions','post_');\
\
  const preForm = document.getElementById('preForm');\
  preForm.addEventListener('submit', (ev) => \{\
    ev.preventDefault();\
    const formData = new FormData(preForm);\
    preData = Object.fromEntries(formData.entries());\
    hide(document.getElementById('preTest'));\
    // now AR scene active\
  \});\
\
  // Marker detection events (A-Frame marker)\
  const markerMirror = document.querySelector('#marker-mirror');\
  if (markerMirror) \{\
    markerMirror.addEventListener('markerFound', () => onMarkerFound('marker-mirror'));\
    markerMirror.addEventListener('markerLost', () => onMarkerLost());\
  \}\
\
  document.getElementById('closeInfo').addEventListener('click', () => \{\
    hide(document.getElementById('infoPanel'));\
    // hide model\
    const model = document.querySelector('#model-mirror');\
    if (model) model.setAttribute('visible', 'false');\
  \});\
\
  document.getElementById('playAnim').addEventListener('click', () => \{\
    const model = document.querySelector('#model-mirror');\
    if (!model) return;\
    // simple rotate animation\
    model.setAttribute('animation', 'property: rotation; to: 0 540 0; dur: 1800; easing: linear;');\
    setTimeout(()=>model.removeAttribute('animation'), 2000);\
  \});\
\
  document.getElementById('playAudio').addEventListener('click', () => \{\
    if (!currentTool) return;\
    if (currentTool.audio) \{\
      const a = new Audio(currentTool.audio);\
      a.play();\
    \}\
  \});\
\
  // quiz button\
  document.getElementById('quizBtn').addEventListener('click', () => \{\
    if (!currentTool) return;\
    showQuiz(currentTool);\
  \});\
\
  // quiz submit\
  document.getElementById('submitQuiz').addEventListener('click', () => \{\
    const qform = document.getElementById('quizForm');\
    const formData = new FormData(qform);\
    const answers = \{\};\
    for (let pair of formData.entries()) answers[pair[0]] = pair[1];\
    // store quiz result in localStorage session\
    const entry = \{ preData, tool: currentTool.id, quiz: answers, timestamp: new Date().toISOString() \};\
    saveEntry(entry);\
    hide(document.getElementById('quizModal'));\
    show(document.getElementById('postTest'));\
  \});\
\
  // post form submit\
  document.getElementById('postForm').addEventListener('submit', (ev) => \{\
    ev.preventDefault();\
    const formData = new FormData(document.getElementById('postForm'));\
    const postObj = Object.fromEntries(formData.entries());\
    // update last entry with post test\
    const db = JSON.parse(localStorage.getItem('drb_entries') || '[]');\
    const last = db[db.length - 1];\
    if (last && last.tool && last.preData && !last.postData) \{\
      last.postData = postObj;\
      last.postTimestamp = new Date().toISOString();\
      localStorage.setItem('drb_entries', JSON.stringify(db));\
    \}\
    hide(document.getElementById('postTest'));\
    alert('Saved. Use "Download CSV" to export data.');\
  \});\
\
  document.getElementById('downloadCsv').addEventListener('click', downloadCsv);\
\});\
\
// called when marker found\
function onMarkerFound(markerId) \{\
  const tool = findToolByMarkerId(markerId);\
  if (!tool) return;\
  currentTool = tool;\
  // show model\
  const model = document.querySelector('#model-mirror');\
  if (model) \{ model.setAttribute('visible', 'true'); model.setAttribute('gltf-model', tool.model); \}\
  // show panel\
  document.getElementById('toolTitle').textContent = tool.name;\
  document.getElementById('toolDesc').textContent = tool.fullDesc;\
  document.getElementById('infoPanel').classList.remove('hidden');\
\}\
\
// called when marker lost\
function onMarkerLost() \{\
  hide(document.getElementById('infoPanel'));\
  currentTool = null;\
\}\
\
// show quiz modal for tool\
function showQuiz(tool) \{\
  const qform = document.getElementById('quizForm');\
  qform.innerHTML = '';\
  document.getElementById('quizTitle').textContent = `Quiz: $\{tool.name\}`;\
  tool.quiz.forEach((q, idx) => \{\
    const div = document.createElement('div');\
    div.innerHTML = `<p>$\{q.q\}</p>`;\
    q.choices.forEach((c, ci) => \{\
      const id = `q$\{idx\}_c$\{ci\}`;\
      div.innerHTML += `<label><input type="radio" name="q$\{idx\}" value="$\{ci\}" required> $\{c\}</label><br>`;\
    \});\
    qform.appendChild(div);\
  \});\
  show(document.getElementById('quizModal'));\
\}\
\
// save entry to localStorage\
function saveEntry(obj) \{\
  const db = JSON.parse(localStorage.getItem('drb_entries') || '[]');\
  db.push(obj);\
  localStorage.setItem('drb_entries', JSON.stringify(db));\
\}\
\
// download CSV of stored entries\
function downloadCsv() \{\
  const db = JSON.parse(localStorage.getItem('drb_entries') || '[]');\
  if (!db.length) \{ alert('No data'); return; \}\
  const rows = [];\
  rows.push(['childName','age','tool','quiz','preCFSS','postCFSS','timestamp']);\
  db.forEach(e => \{\
    const pre = e.preData ? cfssToString(e.preData) : '';\
    const post = e.postData ? cfssToString(e.postData) : '';\
    rows.push([e.preData?.childName || '', e.preData?.age || '', e.tool || '', JSON.stringify(e.quiz || \{\}), `"$\{pre\}"`, `"$\{post\}"`, e.timestamp || '']);\
  \});\
  const csv = rows.map(r => r.join(',')).join('\\n');\
  const blob = new Blob([csv], \{type:'text/csv'\});\
  const url = URL.createObjectURL(blob);\
  const a = document.createElement('a');\
  a.href = url; a.download = 'drb_data.csv'; a.click();\
  URL.revokeObjectURL(url);\
\}\
\
function cfssToString(formObj) \{\
  // convert cfss select fields into comma separated values\
  return cfssItems.map((_,i) => formObj[`q$\{i\}`] || '').join(';');\
\}\
}