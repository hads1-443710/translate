// options.js

// Restores select box and checkbox state using the preferences
// stored in chrome.storage.
const restoreOptions = async () => {
  const settings = await chrome.storage.sync.get({
    source: 'google',
    openaiKey: ''
  });

  document.getElementById('source').value = settings.source;
  document.getElementById('openaiKey').value = settings.openaiKey;

  toggleOpenAIInput(settings.source);
};

// Saves options to chrome.storage
const saveOptions = async () => {
  const source = document.getElementById('source').value;
  const openaiKey = document.getElementById('openaiKey').value;

  await chrome.storage.sync.set({
    source: source,
    openaiKey: openaiKey
  });

  const status = document.getElementById('status');
  status.textContent = 'Settings saved.';
  status.style.display = 'block';
  setTimeout(() => {
    status.style.display = 'none';
  }, 2000);
};

const toggleOpenAIInput = (source) => {
  const group = document.getElementById('openai-group');
  if (source === 'openai') {
    group.classList.remove('hidden');
  } else {
    group.classList.add('hidden');
  }
};

document.addEventListener('DOMContentLoaded', restoreOptions);
document.getElementById('save').addEventListener('click', saveOptions);

document.getElementById('source').addEventListener('change', (e) => {
  toggleOpenAIInput(e.target.value);
});
