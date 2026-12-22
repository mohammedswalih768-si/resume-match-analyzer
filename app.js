'use strict';
const el = id => document.getElementById(id);
const resume = el('resume'), job = el('job');
let terms = new Set(), excluded = new Set();
let report = '';
let revision = 0;

function refresh() {
  revision++;
  for (const [box, counter] of [[resume,'rc'],[job,'jc']]) {
    const count = box.value.match(/\S+/g)?.length || 0;
    el(counter).textContent = count + (count === 1 ? ' word' : ' words');
  }
  el('results').hidden = true;
  el('message').textContent = '';
  el('feedback').textContent = '';
  el('term').value = '';
  report = '';
}
resume.oninput = job.oninput = refresh;
el('editor').onreset = () => setTimeout(refresh,0);
el('sample').onclick = () => {
  if ((resume.value || job.value) && !confirm('Replace both fields with the example?')) return;
  resume.value = 'Electrical engineering diploma graduate. Used AutoCAD and Revit for electrical layouts. Prepared lighting drawings and cable schedules during a BIM project.';
  job.value = 'Seeking an electrical BIM designer with experience in Revit, AutoCAD and Navisworks. Required skills include lighting layouts, cable schedules, clash detection and Excel.';
  refresh();
};
el('import').onclick = () => el('file').click();
el('file').onchange = async event => {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;
  const version = revision;
  try {
    if (!/\.txt$/i.test(file.name) || file.size > 320000) throw new Error();
    const content = await file.text();
    if (version !== revision) return;
    if (!content.trim() || content.length > resume.maxLength || /[\0\uFFFD]/.test(content)) throw new Error();
    if (resume.value && !confirm('Replace your resume with this text file?')) return;
    resume.value = content;
    refresh();
  } catch {
    el('message').textContent = 'Choose a nonempty UTF-8 .txt file up to 80,000 characters.';
  }
};

function chips(id, words) {
  const container = el(id);
  container.textContent = words.length ? '' : 'None';
  for (const word of words) {
    const chip = document.createElement('button');
    const restore = id === 'excluded';
    chip.textContent = word + (restore ? ' +' : ' ×');
    chip.setAttribute('aria-label', (restore ? 'Restore ' : 'Exclude ') + word);
    chip.onclick = () => {
      if (restore) excluded.delete(word);
      else excluded.add(word);
      render();
      el('results').focus({preventScroll:true});
    };
    container.append(chip);
  }
}

function render() {
  const active = [...terms].filter(term => !excluded.has(term));
  const {found, missing, total, score} = Matcher.compare(resume.value,active);
  const display = total ? score + '%' : '—';
  el('score').textContent = display;
  el('ring').style.setProperty('--percent',(score || 0) + '%');
  el('status').textContent = total ? found.length + ' of ' + total + ' selected terms found' :
    'Add or restore a keyword to calculate coverage.';
  chips('found',found);
  chips('missing',missing);
  chips('excluded',[...excluded]);
  const tip = missing.length ? 'Review “' + missing[0] + '” first. If it reflects your experience, describe a specific project, what you did and the outcome.' :
    total ? 'All selected terms appear. Check that your strongest claims include concrete examples and results.' :
    'Choose a skill or phrase that appears in the posting.';
  el('tip').textContent = tip;
  el('save').disabled = !total;
  report = ['Resume Match Analyzer','Keyword coverage: ' + display,el('status').textContent,
    'Found: ' + (found.join(', ') || 'None'),'Missing: ' + (missing.join(', ') || 'None'),
    'Excluded: ' + ([...excluded].join(', ') || 'None'),tip].join('\n\n');
  el('results').hidden = false;
}

el('editor').onsubmit = event => {
  event.preventDefault();
  if (!resume.value.trim() || !job.value.trim()) {
    el('message').textContent = 'Enter both your resume and the job description.';
    return;
  }
  el('message').textContent = '';
  terms = new Set(Matcher.suggest(job.value));
  excluded.clear();
  render();
  el('results').focus({preventScroll:true});
  el('results').scrollIntoView({block:'start'});
};

el('extra').onsubmit = event => {
  event.preventDefault();
  const term = Matcher.index(el('term').value).trim();
  const feedback = el('feedback');
  if (!term || !Matcher.contains(Matcher.index(job.value),term)) {
    feedback.textContent = 'Enter a word or consecutive phrase from the job description.';
    return;
  }
  if (terms.has(term) && !excluded.has(term)) {
    feedback.textContent = 'That keyword is already included.';
    return;
  }
  feedback.textContent = '';
  terms.add(term);
  excluded.delete(term);
  el('term').value = '';
  render();
};

el('save').onclick = () => {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([report],{type:'text/plain;charset=utf-8'}));
  link.download = 'resume-match-report.txt';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href),1000);
};
refresh();
