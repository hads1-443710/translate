// content.js

let selectedText = '';

// Create a container for our extension UI
const container = document.createElement('div');
container.id = 'quick-translator-container';
container.style.all = 'initial'; // Reset styles
container.style.position = 'absolute';
container.style.zIndex = '2147483647'; // Max z-index
container.style.display = 'none';
document.body.appendChild(container);

// Create Shadow DOM
const shadowRoot = container.attachShadow({ mode: 'open' });

// Add styles to Shadow DOM
const style = document.createElement('style');
style.textContent = `
  :host {
    all: initial;
    font-family: sans-serif;
  }
  .qt-btn {
    background-color: #4285f4;
    color: white;
    border: none;
    border-radius: 4px;
    padding: 6px 12px;
    cursor: pointer;
    font-size: 14px;
    box-shadow: 0 2px 5px rgba(0,0,0,0.2);
    display: block;
  }
  .qt-btn:hover {
    background-color: #357ae8;
  }
  .qt-popup {
    background: white;
    border: 1px solid #ccc;
    border-radius: 4px;
    padding: 10px;
    width: 300px;
    box-shadow: 0 4px 10px rgba(0,0,0,0.2);
    font-size: 14px;
    color: #333;
    display: none;
    flex-direction: column;
    background-color: #fff;
  }
  .qt-header {
    font-weight: bold;
    margin-bottom: 8px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-bottom: 1px solid #eee;
    padding-bottom: 5px;
  }
  .qt-header-right {
    display: flex;
    align-items: center;
  }
  .qt-content {
    line-height: 1.5;
    max-height: 200px;
    overflow-y: auto;
  }
  .qt-error {
    color: #d32f2f;
  }
  .qt-loading {
    color: #888;
    font-style: italic;
  }
  .qt-close {
    cursor: pointer;
    color: #888;
    margin-left: 10px;
    font-size: 16px;
  }
  .qt-close:hover {
    color: #333;
  }
  .qt-tts-btn {
    background: none;
    border: none;
    cursor: pointer;
    font-size: 16px;
    padding: 0;
    color: #4285f4;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .qt-tts-btn:hover {
    color: #357ae8;
  }
  .qt-ipa {
    color: #666;
    font-family: 'Lucida Sans Unicode', 'Arial Unicode MS', sans-serif;
    font-size: 13px;
    margin-bottom: 4px;
    display: block;
  }
`;
shadowRoot.appendChild(style);

// UI Elements Wrapper
const wrapper = document.createElement('div');
shadowRoot.appendChild(wrapper);

const translateBtn = document.createElement('button');
translateBtn.className = 'qt-btn';
translateBtn.textContent = 'Translate';
wrapper.appendChild(translateBtn);

const popup = document.createElement('div');
popup.className = 'qt-popup';
popup.innerHTML = `
  <div class="qt-header">
    <span>Vietnamese</span>
    <div class="qt-header-right">
       <button class="qt-tts-btn" title="Listen">🔊</button>
       <span class="qt-close">×</span>
    </div>
  </div>
  <div class="qt-content"></div>
`;
wrapper.appendChild(popup);

const resultDiv = popup.querySelector('.qt-content');
const closeBtn = popup.querySelector('.qt-close');
const ttsBtn = popup.querySelector('.qt-tts-btn');

closeBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  hideUI();
});

ttsBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  if (selectedText) {
    const utterance = new SpeechSynthesisUtterance(selectedText);
    utterance.lang = 'en-US';
    window.speechSynthesis.speak(utterance);
  }
});

function hideUI() {
  container.style.display = 'none';
  translateBtn.style.display = 'block';
  popup.style.display = 'none';
  window.speechSynthesis.cancel(); // Stop speaking if closed
}

// Handle selection
document.addEventListener('mouseup', (e) => {
  // If clicking inside our container, do nothing (allow interaction)
  if (e.target === container) return;

  // Use setTimeout to let the selection update
  setTimeout(() => {
    const selection = window.getSelection();
    const text = selection.toString().trim();

    if (text.length > 0) {
      selectedText = text;
      const range = selection.getRangeAt(0);
      const rect = range.getBoundingClientRect();

      // Check if the selection is inside our popup (edge case)
      if (container.shadowRoot.contains(selection.anchorNode)) return;

      const scrollX = window.scrollX;
      const scrollY = window.scrollY;

      container.style.display = 'block';
      // Position just below the selection
      container.style.left = `${rect.left + scrollX}px`;
      container.style.top = `${rect.bottom + scrollY + 8}px`;

      translateBtn.style.display = 'block';
      popup.style.display = 'none';
    }
  }, 10);
});

document.addEventListener('mousedown', (e) => {
  if (e.target !== container) {
    hideUI();
  }
});

// Handle Translate Click
translateBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  translateBtn.style.display = 'none';
  popup.style.display = 'flex';
  resultDiv.innerHTML = '<span class="qt-loading">Translating...</span>';

  chrome.runtime.sendMessage({
    action: 'translate',
    text: selectedText
  }, (response) => {
    if (chrome.runtime.lastError) {
      resultDiv.innerHTML = `<span class="qt-error">Error: ${chrome.runtime.lastError.message}</span>`;
      return;
    }

    if (response && response.success) {
      let html = '';
      if (response.ipa) {
        html += `<span class="qt-ipa">${response.ipa}</span>`;
      }
      html += `<span>${response.data}</span>`;
      resultDiv.innerHTML = html;
    } else {
      resultDiv.innerHTML = `<span class="qt-error">${response ? response.error : 'Unknown error'}</span>`;
    }
  });
});
