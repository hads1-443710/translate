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
    border-bottom: 1px solid #eee;
    padding-bottom: 5px;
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
  }
  .qt-close:hover {
    color: #333;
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
    <span class="qt-close">×</span>
  </div>
  <div class="qt-content"></div>
`;
wrapper.appendChild(popup);

const resultDiv = popup.querySelector('.qt-content');
const closeBtn = popup.querySelector('.qt-close');

closeBtn.addEventListener('click', (e) => {
  e.stopPropagation(); // Prevent bubbling issues
  hideUI();
});

function hideUI() {
  container.style.display = 'none';
  translateBtn.style.display = 'block';
  popup.style.display = 'none';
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
    // If we are clicking outside, hide, unless we are about to select text.
    // We'll let mouseup handle showing it again if text is selected.
    // But we need to hide it if we just clicked somewhere else to clear selection.

    // Check if selection is empty, if so hide immediately?
    // No, because mousedown happens before selection is cleared usually.

    // We'll rely on the fact that if user clicks away, selection is cleared.
    // But we should check if they clicked on the button.
    // Since the button is in shadow DOM, e.target will be the container if clicked.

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
      resultDiv.innerText = response.data;
    } else {
      resultDiv.innerHTML = `<span class="qt-error">${response ? response.error : 'Unknown error'}</span>`;
    }
  });
});
