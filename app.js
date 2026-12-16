// State
let uploadedFiles = [];
let currentNoteData = null; // { title, blocks: [{ type: 'paragraph'|'bullets'|'diagram', content, items, mermaid, svg, caption }], typos: [{ id, original, suggestion, reason, status: 'pending'|'accepted'|'rejected' }] }

if (typeof mermaid !== 'undefined') {
  mermaid.initialize({
    startOnLoad: false,
    theme: 'default',
    flowchart: { htmlLabels: false, curve: 'basis', nodeSpacing: 40, rankSpacing: 45 }
  });
}

// DOM Elements
const dropzone = document.getElementById('dropzone');
const fileInput = document.getElementById('fileInput');
const browseTrigger = document.getElementById('browseTrigger');
const fileList = document.getElementById('fileList');
const scanBtn = document.getElementById('scanBtn');
const sampleBtn = document.getElementById('sampleBtn');

const uploadView = document.getElementById('uploadView');
const scanningView = document.getElementById('scanningView');
const reviewView = document.getElementById('reviewView');
const exportView = document.getElementById('exportView');

const stepTabs = [
  document.getElementById('stepTab1'),
  document.getElementById('stepTab2'),
  document.getElementById('stepTab3')
];

const reviewDocumentContent = document.getElementById('reviewDocumentContent');
const suggestionsList = document.getElementById('suggestionsList');
const typoCountBadge = document.getElementById('typoCountBadge');
const acceptAllBtn = document.getElementById('acceptAllBtn');
const toExportBtn = document.getElementById('toExportBtn');
const backToReviewBtn = document.getElementById('backToReviewBtn');
const downloadPdfBtn = document.getElementById('downloadPdfBtn');
const pdfContent = document.getElementById('pdfContent');

// Modals
const howModal = document.getElementById('howModal');
const howItWorksBtn = document.getElementById('howItWorksBtn');
const closeHowModal = document.getElementById('closeHowModal');
const resetAppBtn = document.getElementById('resetAppBtn');

if (howItWorksBtn) howItWorksBtn.onclick = () => howModal.classList.remove('hidden');
if (closeHowModal) closeHowModal.onclick = () => howModal.classList.add('hidden');
if (resetAppBtn) {
  resetAppBtn.onclick = (e) => {
    e.preventDefault();
    switchStep(1);
  };
}

// Step Navigation
function switchStep(step) {
  uploadView.classList.add('hidden');
  scanningView.classList.add('hidden');
  reviewView.classList.add('hidden');
  exportView.classList.add('hidden');

  stepTabs.forEach((tab, idx) => {
    tab.classList.toggle('active', idx + 1 === step);
  });

  if (step === 1) uploadView.classList.remove('hidden');
  if (step === 'scanning') scanningView.classList.remove('hidden');
  if (step === 2) reviewView.classList.remove('hidden');
  if (step === 3) exportView.classList.remove('hidden');
}

// File Upload Handling
browseTrigger.onclick = (e) => {
  e.stopPropagation();
  fileInput.click();
};
dropzone.onclick = () => fileInput.click();

dropzone.addEventListener('dragover', (e) => {
  e.preventDefault();
  dropzone.classList.add('dragover');
});
dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
dropzone.addEventListener('drop', (e) => {
  e.preventDefault();
  dropzone.classList.remove('dragover');
  handleFiles(e.dataTransfer.files);
});

fileInput.addEventListener('change', (e) => handleFiles(e.target.files));

async function handleFiles(files) {
  for (const file of Array.from(files)) {
    const isHeic =
      file.type === 'image/heic' ||
      file.type === 'image/heif' ||
      /\.heic$|\.heif$/i.test(file.name);

    if (isHeic && typeof heic2any !== 'undefined') {
      try {
        const convertedBlob = await heic2any({
          blob: file,
          toType: 'image/jpeg',
          quality: 0.85
        });
        const jpegFile = new File(
          [Array.isArray(convertedBlob) ? convertedBlob[0] : convertedBlob],
          file.name.replace(/\.heic$|\.heif$/i, '.jpg'),
          { type: 'image/jpeg' }
        );
        uploadedFiles.push(jpegFile);
      } catch {
        uploadedFiles.push(file);
      }
    } else if (file.type.startsWith('image/') || /\.(jpg|jpeg|png|webp|gif)$/i.test(file.name)) {
      uploadedFiles.push(file);
    }
  }
  renderFileList();
}

function renderFileList() {
  fileList.innerHTML = '';
  uploadedFiles.forEach((file, index) => {
    const url = URL.createObjectURL(file);
    const chip = document.createElement('div');
    chip.className = 'file-chip';
    chip.innerHTML = `
      <img src="${url}" alt="${file.name}" />
      <span>${file.name}</span>
      <button title="Remove" onclick="removeFile(${index})">&times;</button>
    `;
    fileList.appendChild(chip);
  });
  scanBtn.disabled = uploadedFiles.length === 0;
}

window.removeFile = (index) => {
  uploadedFiles.splice(index, 1);
  renderFileList();
};

// Sample Demo Mode
sampleBtn.onclick = () => {
  switchStep('scanning');
  setTimeout(() => {
    currentNoteData = {
      title: 'The Water Cycle — Lecture Notes',
      blocks: [
        {
          type: 'paragraph',
          content: 'The water cycle is often refferred to as the hydrologic cycle. It describes the continuous movement of water on, above, and below the surface of the Earth.'
        },
        {
          type: 'bullets',
          items: [
            'Evaporaton: Heat from the sun turns liquid water from oceans and lakes into water vapor.',
            'Condensashun: Water vapor cools high in the atmosphere and forms clouds.',
            'Precipitation: Condensed water droplets become heavy and fall as rain, snow, or sleet.'
          ]
        },
        {
          type: 'diagram',
          caption: 'Figure 1: Continuous Water Cycle Diagram (preserved from original sketch)',
          svg: `<svg width="360" height="150" viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
            <rect width="360" height="150" rx="8" fill="#faf7fc"/>
            <circle cx="65" cy="85" r="28" fill="#e8dff2" stroke="#6c4d8a" stroke-width="2"/>
            <text x="65" y="89" text-anchor="middle" font-size="11" fill="#2c1d3d" font-family="sans-serif">Evaporation</text>
            <circle cx="180" cy="45" r="30" fill="#e8dff2" stroke="#6c4d8a" stroke-width="2"/>
            <text x="180" y="49" text-anchor="middle" font-size="11" fill="#2c1d3d" font-family="sans-serif">Condensation</text>
            <circle cx="295" cy="85" r="28" fill="#e8dff2" stroke="#6c4d8a" stroke-width="2"/>
            <text x="295" y="89" text-anchor="middle" font-size="11" fill="#2c1d3d" font-family="sans-serif">Precipitation</text>
            <path d="M92 68 Q125 45 148 45" fill="none" stroke="#6c4d8a" stroke-width="2" marker-end="url(#arrow)"/>
            <path d="M212 45 Q245 45 268 68" fill="none" stroke="#6c4d8a" stroke-width="2" marker-end="url(#arrow)"/>
            <path d="M268 102 Q180 135 92 102" fill="none" stroke="#6c4d8a" stroke-width="2" stroke-dasharray="4 3" marker-end="url(#arrow)"/>
            <defs>
              <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 0 L 10 5 L 0 10 z" fill="#6c4d8a"/>
              </marker>
            </defs>
          </svg>`
        }
      ],
      typos: [
        { id: 1, original: 'refferred', suggestion: 'referred', reason: 'Spelling mistake', status: 'pending' },
        { id: 2, original: 'Evaporaton', suggestion: 'Evaporation', reason: 'Missing letter "i"', status: 'pending' },
        { id: 3, original: 'Condensashun', suggestion: 'Condensation', reason: 'Phonetic spelling error', status: 'pending' }
      ]
    };
    switchStep(2);
    renderReviewUI();
  }, 1500);
};

// Netlify Serverless Function Scan
scanBtn.onclick = async () => {
  switchStep('scanning');

  try {
    const imageParts = await Promise.all(uploadedFiles.map(fileToGenerativePart));

    const response = await fetch('/.netlify/functions/scan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageParts })
    });

    const responseText = await response.text();
    let parsed;
    try {
      parsed = JSON.parse(responseText);
    } catch {
      throw new Error(
        `Server returned an HTML error (HTTP ${response.status}). Make sure netlify/functions/scan.js is pushed to GitHub and deployed on Netlify.`
      );
    }

    if (!response.ok) throw new Error(parsed.error || 'Failed to scan notes');

    parsed.typos = (parsed.typos || []).map((t, i) => ({
      ...t,
      id: t.id || i + 1,
      status: 'pending'
    }));

    currentNoteData = parsed;
    switchStep(2);
    renderReviewUI();
  } catch (err) {
    alert('Error scanning notes: ' + err.message);
    switchStep(1);
  }
};

// Compresses & resizes large phone photos, with a FileReader fallback
function fileToGenerativePart(file) {
  return new Promise((resolve, reject) => {
    const fallbackRead = () => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64Data = reader.result.split(',')[1];
        resolve({
          inline_data: {
            mime_type: file.type || 'image/jpeg',
            data: base64Data
          }
        });
      };
      reader.onerror = () => reject(new Error('Could not read image file.'));
      reader.readAsDataURL(file);
    };

    const img = new Image();
    const url = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(url);
      const maxDim = 1600;
      let { width, height } = img;

      if (width > maxDim || height > maxDim) {
        if (width > height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);

      const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
      const base64Data = dataUrl.split(',')[1];

      resolve({
        inline_data: {
          mime_type: 'image/jpeg',
          data: base64Data
        }
      });
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      fallbackRead();
    };

    img.src = url;
  });
}

// Render Review & Export Helpers
function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function applyTyposToText(text, forExport = false) {
  let result = text;
  currentNoteData.typos.forEach((typo) => {
    const regex = new RegExp(`(?<!\\w)${escapeRegExp(typo.original)}(?!\\w)`, 'gi');
    result = result.replace(regex, (match) => {
      let replacement = typo.suggestion;
      if (match[0] === match[0].toUpperCase() && replacement[0]) {
        replacement = replacement[0].toUpperCase() + replacement.slice(1);
      }

      if (forExport) {
        return typo.status === 'accepted' ? replacement : match;
      }
      if (typo.status === 'pending') {
        return `<span class="typo-highlight">${match}</span>`;
      }
      if (typo.status === 'accepted') {
        return `<span class="typo-accepted">${replacement}</span>`;
      }
      return match;
    });
  });
  return result;
}

// Plain-text typo replacement for Mermaid diagrams (avoids injecting HTML spans into Mermaid syntax)
function applyAcceptedTyposPlain(text) {
  let result = text;
  currentNoteData.typos.forEach((typo) => {
    if (typo.status !== 'accepted') return;
    const regex = new RegExp(`(?<!\\w)${escapeRegExp(typo.original)}(?!\\w)`, 'gi');
    result = result.replace(regex, (match) => {
      let replacement = typo.suggestion;
      if (match[0] === match[0].toUpperCase() && replacement[0]) {
        replacement = replacement[0].toUpperCase() + replacement.slice(1);
      }
      return replacement;
    });
  });
  return result;
}

function sanitizeMermaidCode(raw) {
  let code = raw
    .replace(/^```mermaid\s*/i, '')
    .replace(/```$/g, '')
    .trim();

  // 1. Fix empty end-state circles (( )) -> (("●"))
  code = code.replace(/\(\(\s*\)\)/g, '(("●"))');

  // 2. Fix empty decision diamonds {" "} -> {"?"}
  code = code.replace(/\{\s*"\s*"\s*\}/g, '{"?"}').replace(/\{\s*\}/g, '{"?"}');

  // 3. Fix inner double quotes and raw line breaks inside ["..."] labels
  code = code.replace(/\["([\s\S]*?)"\]/g, (match, inner) => {
    const cleaned = inner
      .replace(/"/g, "'")
      .replace(/\r?\n/g, '<br/>');
    return `["${cleaned}"]`;
  });

  return code;
}

function renderDocumentHTML(forExport = false) {
  let html = `<h3>${currentNoteData.title}</h3>`;
  currentNoteData.blocks.forEach((block) => {
    if (block.type === 'paragraph') {
      html += `<p>${applyTyposToText(block.content, forExport)}</p>`;
    } else if (block.type === 'bullets') {
      html += '<ul>';
      block.items.forEach((item) => {
        html += `<li>${applyTyposToText(item, forExport)}</li>`;
      });
      html += '</ul>';
    } else if (block.type === 'diagram') {
      if (block.mermaid) {
        const diagramCode = applyAcceptedTyposPlain(block.mermaid);
        html += `
          <div class="diagram-container">
            <div class="mermaid-target" data-code="${encodeURIComponent(diagramCode)}"></div>
            ${block.caption ? `<div class="diagram-caption">${block.caption}</div>` : ''}
          </div>
        `;
      } else if (block.svg) {
        html += `
          <div class="diagram-container">
            ${block.svg}
            ${block.caption ? `<div class="diagram-caption">${block.caption}</div>` : ''}
          </div>
        `;
      }
    }
  });
  return html;
}

async function renderMermaidDiagrams(container) {
  if (typeof mermaid === 'undefined') return;
  const targets = container.querySelectorAll('.mermaid-target');

  for (let i = 0; i < targets.length; i++) {
    const el = targets[i];
    const rawCode = decodeURIComponent(el.dataset.code || '');
    const code = sanitizeMermaidCode(rawCode);
    const uniqueId = `mermaid-svg-${Date.now()}-${i}`;
    try {
      const { svg } = await mermaid.render(uniqueId, code);
      el.innerHTML = svg;
      const svgEl = el.querySelector('svg');
      if (svgEl) {
        svgEl.style.maxWidth = '100%';
        svgEl.style.height = 'auto';
      }
    } catch (err) {
      console.error('Mermaid render error:', err, '\nCode:\n', code);
      el.innerHTML = `<pre style="text-align:left;font-size:12px;color:#b91c1c;white-space:pre-wrap;">Diagram syntax error:\n${code}</pre>`;
    }
  }
}

function renderReviewUI() {
  reviewDocumentContent.innerHTML = renderDocumentHTML(false);
  renderMermaidDiagrams(reviewDocumentContent);

  const pendingCount = currentNoteData.typos.filter((t) => t.status === 'pending').length;
  typoCountBadge.textContent = pendingCount;

  suggestionsList.innerHTML = '';
  if (currentNoteData.typos.length === 0) {
    suggestionsList.innerHTML = '<p class="section-sub">No spelling mistakes found!</p>';
    return;
  }

  currentNoteData.typos.forEach((typo) => {
    const card = document.createElement('div');
    card.className = `suggestion-card ${typo.status !== 'pending' ? 'resolved' : ''}`;
    card.innerHTML = `
      <div class="suggestion-diff">
        <span class="word-wrong">${typo.original}</span>
        <span>→</span>
        <span class="word-right">${typo.suggestion}</span>
      </div>
      <div class="suggestion-reason">${typo.reason}</div>
      <div class="suggestion-actions">
        ${
          typo.status === 'pending'
            ? `<button class="btn-accept" onclick="resolveTypo(${typo.id}, 'accepted')">Accept</button>
               <button class="btn-reject" onclick="resolveTypo(${typo.id}, 'rejected')">Reject</button>`
            : `<span class="suggestion-reason">Marked as ${typo.status}</span>`
        }
      </div>
    `;
    suggestionsList.appendChild(card);
  });
}

window.resolveTypo = (id, status) => {
  const typo = currentNoteData.typos.find((t) => t.id === id);
  if (typo) {
    typo.status = status;
    renderReviewUI();
  }
};

acceptAllBtn.onclick = () => {
  currentNoteData.typos.forEach((t) => {
    if (t.status === 'pending') t.status = 'accepted';
  });
  renderReviewUI();
};

// Export & PDF Download
toExportBtn.onclick = () => {
  switchStep(3);
  pdfContent.innerHTML = renderDocumentHTML(true);
  renderMermaidDiagrams(pdfContent);
};

backToReviewBtn.onclick = () => {
  switchStep(2);
  renderReviewUI();
};

downloadPdfBtn.onclick = () => {
  const opt = {
    margin: 0.5,
    filename: `${(currentNoteData.title || 'InkSync-Notes').replace(/\s+/g, '-')}.pdf`,
    image: { type: 'jpeg', quality: 0.98 },
    html2canvas: { scale: 2 },
    jsPDF: { unit: 'in', format: 'letter', orientation: 'portrait' }
  };
  html2pdf().set(opt).from(pdfContent).save();
};