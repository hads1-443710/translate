// options.js

// Restores select box and checkbox state using the preferences
// stored in chrome.storage.
const restoreOptions = async () => {
  const settings = await chrome.storage.sync.get({
    source: 'google',
    openaiKey: '',
    geminiKey: ''
  });

  document.getElementById('source').value = settings.source;
  document.getElementById('openaiKey').value = settings.openaiKey;
  document.getElementById('geminiKey').value = settings.geminiKey;

  toggleKeyInputs(settings.source);
};

// Saves options to chrome.storage
const saveOptions = async () => {
  const source = document.getElementById('source').value;
  const openaiKey = document.getElementById('openaiKey').value;
  const geminiKey = document.getElementById('geminiKey').value;

  await chrome.storage.sync.set({
    source: source,
    openaiKey: openaiKey,
    geminiKey: geminiKey
  });

  const status = document.getElementById('status');
  status.textContent = 'Settings saved.';
  status.style.display = 'block';
  setTimeout(() => {
    status.style.display = 'none';
  }, 2000);
};

const toggleKeyInputs = (source) => {
  const openaiGroup = document.getElementById('openai-group');
  const geminiGroup = document.getElementById('gemini-group');

  // Hide all first
  openaiGroup.classList.add('hidden');
  geminiGroup.classList.add('hidden');

  if (source === 'openai') {
    openaiGroup.classList.remove('hidden');
  } else if (source === 'gemini') {
    geminiGroup.classList.remove('hidden');
  }
};

document.addEventListener('DOMContentLoaded', restoreOptions);
document.getElementById('save').addEventListener('click', saveOptions);

document.getElementById('source').addEventListener('change', (e) => {
  toggleKeyInputs(e.target.value);
});

document.getElementById('open-pdf').addEventListener('click', () => {
  chrome.tabs.create({ url: 'pdf_viewer.html' });
});
